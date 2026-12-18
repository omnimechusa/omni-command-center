"""Generic, offline single-plugin packaging. Requires PyYAML; JSON examples require jsonschema.

Business instructions and validation expectations belong in caller-supplied local
files, never in this utility. No installation, network, credential or job access.
"""
from pathlib import Path, PurePosixPath
import argparse
import hashlib
import json
import re
import zipfile
import yaml


class PackageError(ValueError):
    pass


class UniqueLoader(yaml.SafeLoader):
    pass


def unique_mapping(loader, node, deep=False):
    mapping = {}
    for key_node, value_node in node.value:
        key = loader.construct_object(key_node, deep=deep)
        if key in mapping:
            raise PackageError('Duplicate frontmatter key')
        mapping[key] = loader.construct_object(value_node, deep=deep)
    return mapping


UniqueLoader.add_constructor(yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, unique_mapping)


def safe_member(name):
    path = PurePosixPath(name)
    if not name or '\\' in name or ':' in name or path.is_absolute() or any(p in {'.', '..'} for p in name.split('/')):
        raise PackageError('Unsafe package member')
    return name


def source_files(source):
    source = Path(source).resolve(strict=True)
    result = {}
    folded = set()
    for path in source.rglob('*'):
        if path.is_symlink():
            raise PackageError('Source symlink refused')
        if not path.is_file():
            continue
        name = safe_member(path.relative_to(source).as_posix())
        if name.casefold() in folded:
            raise PackageError('Case-colliding source members')
        folded.add(name.casefold())
        result[name] = path.read_bytes()
    return result


def archive_files(archive):
    with zipfile.ZipFile(archive) as stream:
        names = [info.filename for info in stream.infolist() if not info.is_dir()]
        if len(names) != len(set(n.casefold() for n in names)):
            raise PackageError('Duplicate archive members')
        for name in names:
            safe_member(name)
        manifests = [n for n in names if n.endswith('.claude-plugin/plugin.json')]
        if len(manifests) != 1:
            raise PackageError('Expected one plugin manifest')
        prefix = manifests[0][:-len('.claude-plugin/plugin.json')]
        if any(not n.startswith(prefix) for n in names):
            raise PackageError('Archive contains files outside its plugin root')
        if stream.testzip() is not None:
            raise PackageError('Archive integrity check failed')
        return {n[len(prefix):]: stream.read(n) for n in names}


def skill_documents(files):
    result = {}
    skill_names = {PurePosixPath(n).parts[1] for n in files if n.startswith('skills/') and len(PurePosixPath(n).parts) > 2}
    for name in sorted(skill_names):
        member = f'skills/{name}/SKILL.md'
        if member not in files:
            raise PackageError(f'{name}: missing SKILL.md')
        try:
            text = files[member].decode('utf-8-sig').replace('\r\n', '\n')
            match = re.fullmatch(r'---\n(.*?)\n---\n(.*)', text, re.S)
            if not match:
                raise ValueError()
            metadata = yaml.load(match[1], Loader=UniqueLoader)
        except Exception:
            raise PackageError(f'{name}: invalid UTF-8/frontmatter') from None
        if not isinstance(metadata, dict) or metadata.get('name') != name or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', name):
            raise PackageError(f'{name}: invalid skill identity')
        description = metadata.get('description')
        physical = re.findall(r'^description:(.*)$', match[1], re.M)
        if not isinstance(description, str) or not description.strip() or '\n' in description or len(physical) != 1 or not physical[0].strip() or physical[0].lstrip().startswith(('|', '>')):
            raise PackageError(f'{name}: description must occupy one line')
        result[name] = {'metadata': metadata, 'body': match[2].lstrip('\n')}
    if not result:
        raise PackageError('No skills found')
    return result


def validate(files, baseline=None, rules=None):
    manifests = [p for p in files if p.endswith('.claude-plugin/plugin.json')]
    if manifests != ['.claude-plugin/plugin.json']:
        raise PackageError('Expected one manifest at plugin root')
    try:
        manifest = json.loads(files['.claude-plugin/plugin.json'])
    except Exception:
        raise PackageError('Invalid plugin manifest') from None
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', str(manifest.get('name', ''))) or not re.fullmatch(r'\d+\.\d+\.\d+', str(manifest.get('version', ''))):
        raise PackageError('Invalid plugin name or version')
    skills = skill_documents(files)
    if baseline is not None:
        if baseline.keys() - files.keys() or skill_documents(baseline).keys() - skills.keys():
            raise PackageError('Baseline file or skill was removed')
    rules = rules or {}
    if rules.keys() - {'required_body_blocks', 'exact_descriptions', 'first_body_prefixes', 'json_examples'}:
        raise PackageError('Unknown validation rule')
    for rule in rules.get('required_body_blocks', []):
        for name in rule['skills']:
            if name not in skills or rule['text'] not in skills[name]['body']:
                raise PackageError(f'{name}: required body block absent')
    for name, text in rules.get('exact_descriptions', {}).items():
        if name not in skills or skills[name]['metadata']['description'] != text:
            raise PackageError(f'{name}: description mismatch')
    for name, text in rules.get('first_body_prefixes', {}).items():
        if name not in skills or not skills[name]['body'].startswith(text):
            raise PackageError(f'{name}: first body instruction mismatch')
    example_count = 0
    for rule in rules.get('json_examples', []):
        from jsonschema import Draft7Validator, FormatChecker
        schema = json.loads(Path(rule['schema_path']).read_text(encoding='utf-8-sig'))
        for part in rule.get('schema_pointer', '').split('/')[1:]:
            schema = schema[part.replace('~1', '/').replace('~0', '~')]
        examples = re.findall(r'```json\s*\n(.*?)\n```', skills[rule['skill']]['body'], re.S)
        if not examples:
            raise PackageError('Required JSON example absent')
        try:
            validator = Draft7Validator(schema, format_checker=FormatChecker())
            for example in examples:
                validator.validate(json.loads(example))
                example_count += 1
        except Exception:
            raise PackageError('JSON example failed its supplied schema') from None
    return {'manifest': manifest, 'skills': sorted(skills), 'skillCount': len(skills), 'fileCount': len(files), 'examplesValidated': example_count}


def package(source, output, baseline=None, rules=None):
    output = Path(output).resolve()
    if output.exists() or output.is_relative_to(Path(source).resolve()):
        raise PackageError('Output must be a fresh path outside the source')
    files = source_files(source)
    result = validate(files, archive_files(baseline) if baseline else None, rules)
    with zipfile.ZipFile(output, 'x', compression=zipfile.ZIP_DEFLATED) as stream:
        for name, data in sorted(files.items()):
            info = zipfile.ZipInfo(result['manifest']['name'] + '/' + name, date_time=(1980, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o100644 << 16
            stream.writestr(info, data)
    if archive_files(output) != files:
        raise PackageError('Package readback mismatch')
    return {**result, 'sha256': hashlib.sha256(output.read_bytes()).hexdigest(), 'bytes': output.stat().st_size}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source')
    parser.add_argument('output')
    parser.add_argument('--baseline')
    parser.add_argument('--rules', help='Private JSON expectations; not embedded in this generic tool')
    args = parser.parse_args()
    expectations = json.loads(Path(args.rules).read_text(encoding='utf-8-sig')) if args.rules else None
    try:
        print(json.dumps(package(args.source, args.output, args.baseline, expectations), indent=2))
    except PackageError as error:
        parser.exit(1, str(error) + '\n')
