"""Publish only the already-approved Meta queue and verify each provider receipt."""
import json
import re
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode, urlsplit
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from contentpush_meta import upload_photo

API = 'https://graph.facebook.com/v25.0/'
REMOTE = re.compile(r'[0-9_]+')
SOCIAL = ('facebook', 'instagram')


class MetaFailure(RuntimeError):
    pass


def request(settings, path, fields=None):
    req = Request(API + path, data=None if fields is None else urlencode(fields).encode(),
                  headers={'Authorization': 'Bearer ' + settings['META_TOKEN']})
    try:
        with urlopen(req, timeout=35) as response:
            return json.load(response)
    except HTTPError as error:
        try:
            detail = json.load(error).get('error', {})
            code = detail.get('code')
            # Meta's own words, so a refused post says why. Never the request or the token.
            words = str(detail.get('error_user_msg') or detail.get('message') or '')
            words = re.sub(r'(?i)(access_token=|bearer )\S+|EAA\w{20,}', '[hidden]', words)[:200].strip()
        except (ValueError, OSError, AttributeError):
            code, words = None, ''
        if code == 190 or error.code == 401:
            raise MetaFailure('Meta token expired or invalid.') from None
        raise MetaFailure(f'Meta returned HTTP {error.code}' + (f': {words}' if words else '.')) from None
    except (URLError, ValueError, OSError):
        raise MetaFailure('Meta response could not be verified.') from None


def remote_id(response):
    value = str(response.get('id', ''))
    if not REMOTE.fullmatch(value):
        raise MetaFailure('Meta did not return a valid post ID.')
    return value


def discover_accounts(settings):
    page = settings.get('META_PAGE_ID', '')
    instagram = settings.get('META_IG_USER_ID', '')
    if not page:
        for edge in ('me/accounts', 'me/assigned_pages'):
            try:
                rows = request(settings, edge+'?fields=id,name,instagram_business_account&limit=100').get('data', [])
            except MetaFailure as error:
                if 'token expired' in str(error):
                    raise
                continue
            matching = [row for row in rows if 'omni mechanical' in row.get('name', '').casefold()]
            if len(matching) == 1:
                page = remote_id(matching[0])
                instagram = instagram or str((matching[0].get('instagram_business_account') or {}).get('id') or '')
                break
    if page and not instagram:
        try:
            record = request(settings, page+'?fields=instagram_business_account')
            instagram = str((record.get('instagram_business_account') or {}).get('id') or '')
        except MetaFailure as error:
            if 'token expired' in str(error):
                raise
    return page, instagram


def check_post(settings, remote, channel, due, now):
    facebook = channel == 'facebook'
    fields = ('id,is_published,permalink_url,created_time,scheduled_publish_time'
              if facebook else 'id,permalink,timestamp')
    value = request(settings, remote + '?fields=' + fields)
    if remote_id(value) != remote:
        raise MetaFailure('Meta returned a different post ID.')
    if facebook and value.get('is_published') is False:
        try:
            raw = str(value['scheduled_publish_time'])
            actual = int(raw) if raw.isdigit() else int(datetime.fromisoformat(raw.replace('Z', '+00:00')).timestamp())
        except (ValueError, KeyError, TypeError):
            raise MetaFailure('Facebook did not confirm a schedule time.') from None
        if actual != int(due.timestamp()):
            raise MetaFailure('Facebook returned a different schedule time.')
        return {'metaStatus': 'scheduled', 'metaReason': '', 'scheduledFor': due.isoformat()}
    permalink = value.get('permalink_url') or value.get('permalink') or ''
    link = urlsplit(permalink)
    domains = {'facebook.com', 'www.facebook.com', 'm.facebook.com'} if facebook else {'instagram.com', 'www.instagram.com'}
    if (facebook and value.get('is_published') is not True) or link.scheme != 'https' or link.hostname not in domains or not link.path.strip('/'):
        raise MetaFailure('Meta did not confirm a public post URL.')
    timestamp = value.get('created_time') if facebook else value.get('timestamp')
    try:
        published = datetime.fromisoformat(str(timestamp).replace('Z', '+00:00'))
        if published.tzinfo is None or published > now:
            raise ValueError
    except ValueError:
        raise MetaFailure('Meta did not confirm the post timestamp.') from None
    return {'metaStatus': 'published', 'metaReason': '', 'metaPublicationVerified': True,
            'publishedAt': published.isoformat(), 'publishedUrl': permalink}


def instagram_images(settings, row, images, page):
    public = row.get('approvedPublicImageUrls') or []
    if public:
        if not isinstance(public, list) or any(not isinstance(url, str) or urlsplit(url).scheme != 'https' for url in public):
            raise MetaFailure('The approved Instagram image URL is invalid.')
        return public
    urls = []
    for image in images:
        photo = upload_photo({**settings, 'META_PAGE_TOKEN': settings['META_TOKEN'], 'META_PAGE_ID': page}, image)
        result = request(settings, photo + '?fields=images')
        url = next((entry.get('source') for entry in result.get('images', []) if entry.get('source')), '')
        if urlsplit(url).scheme != 'https':
            raise MetaFailure('Meta did not return an image URL for Instagram.')
        urls.append(url)
    return urls


def create_post(settings, channel, account, page, row, message, images, due, remember):
    if channel == 'facebook':
        fields = {'message': message, 'published': 'false', 'scheduled_publish_time': int(due.timestamp())}
        if images:
            fields['attached_media'] = json.dumps([{'media_fbid': upload_photo(
                {**settings, 'META_PAGE_TOKEN': settings['META_TOKEN'], 'META_PAGE_ID': page}, image)} for image in images])
        remember('attempt')
        return remote_id(request(settings, page + '/feed', fields))
    urls = instagram_images(settings, row, images, page)
    if not 1 <= len(urls) <= 10:
        raise MetaFailure('Instagram needs one to ten approved images.')
    if len(urls) == 1:
        container = remote_id(request(settings, account + '/media', {'image_url': urls[0], 'caption': message}))
    else:
        children = [remote_id(request(settings, account + '/media', {'image_url': url, 'is_carousel_item': 'true'})) for url in urls]
        container = remote_id(request(settings, account + '/media', {'media_type': 'CAROUSEL', 'children': ','.join(children), 'caption': message}))
    remember('attempt')
    return remote_id(request(settings, account + '/media_publish', {'creation_id': container}))


def due_at(content, row):
    wall = datetime.strptime(row['date'] + ' ' + row['time'], '%Y-%m-%d %I:%M %p')
    time = wall.replace(tzinfo=content.pacific())
    if time.utcoffset() != time.replace(fold=1).utcoffset():
        raise ValueError('Ambiguous schedule time')
    return time


def schedule_facebook(content, rows, instant):
    reserved = set()
    backlog = []
    assignments = {}
    for key, row in rows.items():
        if str(row.get('channel','')).casefold() != 'facebook':
            continue
        try:
            requested = due_at(content, row)
            if row.get('scheduledFor'):
                requested = datetime.fromisoformat(row['scheduledFor'].replace('Z','+00:00'))
        except (TypeError, ValueError, KeyError):
            continue
        if row.get('scheduledIn') or requested.timestamp() >= instant.timestamp() + 600:
            reserved.add(int(requested.timestamp()))
        elif row.get('status') == 'approved':
            backlog.append((requested, key))
    tomorrow = instant.astimezone(content.pacific()).date() + timedelta(days=1)
    day = tomorrow
    for requested, key in sorted(backlog):
        clock=requested.astimezone(content.pacific()).time().replace(tzinfo=None)
        candidate=datetime.combine(day, clock, content.pacific())
        while int(candidate.timestamp()) in reserved:
            day += timedelta(days=1)
            candidate=datetime.combine(day, clock, content.pacific())
        assignments[key]=candidate
        reserved.add(int(candidate.timestamp()))
        day += timedelta(days=1)
    return assignments


def run(content, path, settings, status, dry, instagram=True):
    rows = content.queue_data(path.read_bytes(), path.parent)[1]
    instant = content.now()
    catchup = schedule_facebook(content,rows,instant)
    report = {'observedAt': content.stamp(instant), 'state': 'ready', 'reason': ''}
    status['meta'] = report
    board_status = path.parent / 'meta-status35.json'
    if not settings.get('META_TOKEN'):
        report.update(state='failed', reason='META_TOKEN is missing.')
        if not dry:
            content.state_write(board_status, report)
        return
    try:
        page, ig = discover_accounts(settings) if not dry else ('','')
    except MetaFailure as error:
        report.update(state='failed', reason=str(error))
        content.state_write(board_status, report)
        return
    if page and not dry:
        try:
            page_token=request(settings,page+'?fields=access_token').get('access_token')
            if not page_token:raise MetaFailure('Meta did not return a Page access token.')
            settings={**settings,'META_TOKEN':page_token}
        except MetaFailure as error:
            report.update(state='failed',reason=str(error))
            content.state_write(board_status,report)
            return
    ledger_path = content.HERE / 'meta-attempts35.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8-sig')) if ledger_path.exists() else {}
    def remember(key, value):
        ledger[key] = value
        content.state_write(ledger_path, ledger)
    for key, row in rows.items():
        channel = str(row.get('channel', '')).strip().casefold()
        if channel not in SOCIAL or row.get('status') not in ('approved', 'posted', 'waiting on Meta token'):
            continue
        if row.get('metaPublicationVerified') and row.get('publishedUrl'):
            continue
        if channel == 'instagram':
            continue
        ref = str(row.get('scheduledIn') or '')
        previous = ledger.get(key)
        prior_id = previous.get('id') if isinstance(previous,dict) else previous
        remote = ref.removeprefix('meta:') if ref.startswith('meta:') else prior_id
        if ref and not ref.startswith('meta:'):
            continue
        if row.get('status') == 'posted' and not remote:
            continue
        try:
            saved = row.get('scheduledFor') or (previous.get('due') if isinstance(previous,dict) else None)
            due = datetime.fromisoformat(saved.replace('Z','+00:00')) if saved else catchup.get(key) or due_at(content, row)
            remaining = (due - instant).total_seconds()
            if remote == 'attempt':
                raise MetaFailure('Publication outcome needs verification before another attempt.')
            if remote and remaining > 0 and row.get('metaStatus') == 'scheduled':
                continue
            if not remote and ((channel == 'instagram' and remaining > 0) or (channel == 'facebook' and remaining > 14 * 86400)):
                continue
            if not remote and channel == 'facebook' and remaining < 600:
                raise MetaFailure('Facebook needs a future approved time at least 10 minutes away.')
            if dry:
                continue
            if channel == 'facebook' and not re.fullmatch(r'\d+', page):
                raise MetaFailure('META_PAGE_ID is missing or invalid.')
            if channel == 'instagram' and (not re.fullmatch(r'\d+', ig) or not re.fullmatch(r'\d+', page)):
                raise MetaFailure('META_IG_USER_ID or META_PAGE_ID is missing or invalid.')
            if not remote:
                current = content.queue_data(path.read_bytes(), path.parent)[1].get(key)
                if current != row:
                    continue
                message, images, missing = content.post_content(row, path.parent)
                if missing:
                    raise MetaFailure('An approved image is missing.')
                remote = create_post(settings, channel, ig, page, row, message, images, due, lambda value: remember(key, value))
                remember(key, {"id":remote,"due":due.isoformat()})
            receipt = check_post(settings, remote, channel, due, content.now())
            receipt['metaVerifiedAt'] = content.stamp(content.now())
            if not ref:
                receipt['scheduledIn'] = 'meta:' + remote
            elif 'scheduledFor' in receipt:
                receipt.pop('scheduledFor')
            if receipt['metaStatus'] == 'published' and row.get('status') != 'posted':
                receipt['status'] = 'posted'
            content.write_receipt(path, key, row, receipt)
        except (RuntimeError, TypeError, ValueError, KeyError, OSError) as error:
            reason = str(error) if isinstance(error, MetaFailure) else 'The approved post or its receipt could not be verified.'
            if not dry and 'token expired' not in reason and row.get('metaReason') != reason:
                try:
                    content.write_receipt(path, key, row, {'metaStatus': 'failed', 'metaReason': reason})
                except (RuntimeError, OSError):
                    pass
            if report['state'] != 'failed':
                report.update(state='failed', reason=reason)
            if 'token expired' in reason:
                report.update(state='failed', reason=reason)
                break
    if not dry:
        content.state_write(board_status, report)
