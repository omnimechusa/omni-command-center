"""Meta Page schedules; never publish immediately or send Meta posts to Buffer."""
from datetime import datetime, timezone
import json
import re
import mimetypes
import uuid
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen

SETTINGS = ('META_PAGE_ID', 'META_IG_USER_ID', 'META_PAGE_TOKEN')

def request(settings, path, fields=None):
    req = Request('https://graph.facebook.com/v25.0/' + path,
                  data=None if fields is None else urlencode(fields).encode(),
                  headers={'Authorization':'Bearer ' + settings['META_PAGE_TOKEN'],
                           'User-Agent':'OmniContentPush/1.0'})
    try:
        with urlopen(req, timeout=35) as response:
            return json.load(response)
    except HTTPError as error:
        # Never log request URLs or response bodies, which can reflect credentials.
        raise RuntimeError(f'Meta HTTP {error.code}; check Page permissions and token expiry.') from None
    except (URLError, ValueError):
        raise RuntimeError('Meta response could not be verified; inspect Planner before retrying.') from None

def upload_photo(settings, path):
    boundary = 'omni' + uuid.uuid4().hex
    # An unpublished photo upload is attached to the future Page feed schedule.
    name = path.name.replace('"', '').replace('\r', '').replace('\n', '')
    media_type = mimetypes.guess_type(name)[0] or 'application/octet-stream'
    body = (f'--{boundary}\r\nContent-Disposition: form-data; name="published"\r\n\r\nfalse\r\n'
            f'--{boundary}\r\nContent-Disposition: form-data; name="source"; filename="{name}"\r\n'
            f'Content-Type: {media_type}\r\n\r\n').encode() + path.read_bytes() + f'\r\n--{boundary}--\r\n'.encode()
    req = Request('https://graph.facebook.com/v25.0/' + settings['META_PAGE_ID'] + '/photos', data=body,
                  headers={'Authorization':'Bearer ' + settings['META_PAGE_TOKEN'],
                           'Content-Type':'multipart/form-data; boundary=' + boundary})
    try:
        with urlopen(req, timeout=90) as response:
            photo = json.load(response)
        if not re.fullmatch(r'\d+', str(photo.get('id', ''))):
            raise RuntimeError('Meta did not confirm the unpublished photo upload.')
        return photo['id']
    except (HTTPError, URLError, ValueError):
        raise RuntimeError('Meta photo upload failed; inspect unpublished media before retrying.') from None

def confirmed_publication(row, settings):
    reference = str(row.get('scheduledIn') or '')
    channel = str(row.get('channel') or '').casefold()
    if not re.fullmatch(r'meta:[0-9_]+', reference) or channel not in ('facebook','instagram'):
        return None
    remote = reference.partition(':')[2]
    fields = 'id,is_published,permalink_url,created_time' if channel == 'facebook' else 'id,permalink,timestamp'
    data = request(settings, remote+'?fields='+fields)
    if str(data.get('id')) != remote or (channel=='facebook' and data.get('is_published') is not True):
        return None
    link = data.get('permalink_url') or data.get('permalink') or ''
    parsed = urlsplit(link)
    valid = ('facebook.com','www.facebook.com','m.facebook.com','fb.com','www.fb.com') if channel=='facebook' else ('instagram.com','www.instagram.com')
    if parsed.scheme!='https' or parsed.hostname not in valid:
        return None
    raw = data.get('created_time') if channel=='facebook' else data.get('timestamp')
    try:
        published = datetime.fromisoformat(str(raw).replace('Z','+00:00'))
        if published.tzinfo is None or published > datetime.now(timezone.utc):
            return None
    except (ValueError, TypeError):
        return None
    return {'metaStatus':'published','metaReason':'','metaPublicationVerified':True,
            'metaVerifiedAt':datetime.now(timezone.utc).isoformat(),
            'publishedAt':published.isoformat(),'publishedUrl':link}


def reconcile(content,path,settings,status,dry):
    rows=content.queue_data(path.read_bytes(),path.parent)[1]
    results=[]
    if not settings.get('META_PAGE_TOKEN'):
        return results
    for post_id,row in rows.items():
        if not str(row.get('scheduledIn','')).startswith('meta:') or row.get('metaPublicationVerified'):
            continue
        if row.get('status') not in ('approved','posted'):
            continue
        try:
            receipt=confirmed_publication(row,settings)
            if receipt and not dry:
                content.write_receipt(path,post_id,row,receipt)
            results.append({'id':post_id,'verifiedPublication':bool(receipt)})
        except (RuntimeError, ValueError):
            results.append({'id':post_id,'verifiedPublication':False,'error':'Meta readback unavailable'})
    status['metaReadback']=results
    return results

def run(content, path, settings, status, dry):
    rows = content.queue_data(path.read_bytes(), path.parent)[1]
    reconcile(content,path,settings,status,dry)
    rows = content.queue_data(path.read_bytes(), path.parent)[1]
    planned, _, errors = content.classify(rows, content.now())
    if errors:
        raise content.PushError('; '.join(errors))
    planned = [item for item in planned if item['service'] in ('facebook', 'instagram')]
    status['metaMissing'] = [key for key in SETTINGS if not settings.get(key)]
    status['metaPlan'] = planned
    for item in planned:
        required = ('META_PAGE_ID','META_PAGE_TOKEN') if item['service']=='facebook' else SETTINGS
        missing = [key for key in required if not settings.get(key)]
        if missing:
            item['blocked'] = 'Missing ' + ', '.join(missing)
            if not dry:
                content.write_receipt(path, item['id'], rows[item['id']], {
                    'metaStatus':'waiting on Meta token', 'scheduleNote':item['blocked'], '_at':content.stamp(content.now())})
            continue
        elif item['service'] == 'instagram':
            item['blocked'] = 'Instagram media_publish has no future scheduling parameter; Planner scheduling needs a supported scheduling integration.'
        row = rows[item['id']]
        text, media, missing_photos = content.post_content(row, path.parent)
        item['photoAttached'] = bool(media)
        if missing_photos:
            item['blocked'] = 'Approved photo files are missing; resolve them before a Meta schedule.'
        if dry:
            continue
        if item.get('blocked'):
            content.write_receipt(path, item['id'], row, {'metaStatus':'failed', 'metaReason':item['blocked'],
                                  'scheduleNote':item['blocked'], '_at':content.stamp(content.now())})
            continue
        page = settings['META_PAGE_ID']
        if not re.fullmatch(r'\d+', page):
            raise content.PushError('META_PAGE_ID must be numeric.')
        due = int(datetime.fromisoformat(item['dueAt'].replace('Z', '+00:00')).timestamp())
        seconds = due - datetime.now(timezone.utc).timestamp()
        if not 600 <= seconds <= 30 * 86400:
            raise content.PushError('Meta schedule must be 10 minutes to 30 days ahead.')
        if content.queue_data(path.read_bytes(), path.parent)[1].get(item['id']) != row:
            raise content.PushError('Approved Meta item changed before scheduling.')
        try:
            fields = {'message':text, 'published':'false', 'scheduled_publish_time':due}
            if media:
                fields['attached_media'] = json.dumps([{'media_fbid':upload_photo(settings, photo)} for photo in media])
            result = request(settings, page + '/feed', fields)
            post_id = result.get('id')
            if not post_id or not re.fullmatch(r'[\d_]+', str(post_id)):
                raise RuntimeError('Meta did not return a post ID; inspect Planner before retrying.')
            verified = request(settings, str(post_id) + '?fields=id,is_published,scheduled_publish_time')
            if verified.get('is_published') is not False or int(verified.get('scheduled_publish_time', 0)) != due:
                raise RuntimeError('Meta did not confirm the requested unpublished schedule.')
            content.write_receipt(path, item['id'], row, {'scheduledIn':'meta:' + str(post_id),
                'metaStatus':'scheduled', 'metaReason':'', 'metaVerifiedAt':content.stamp(content.now()), 'scheduledFor':item['dueAt'], 'scheduleNote':'Scheduled in Meta for ' + item['dueAt'],
                '_at':content.stamp(content.now())})
        except RuntimeError as error:
            raise content.PushError(str(error)) from None
