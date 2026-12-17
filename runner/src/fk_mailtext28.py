"""Complete visible mail-body extraction with stable, bounded evidence lines."""
from html.parser import HTMLParser
import textwrap
class _Body(HTMLParser):
    def __init__(self):super().__init__(convert_charrefs=True);self.parts=[];self.hidden=0
    def handle_starttag(self,tag,attrs):
        if tag in {'head','style','script','noscript'}:self.hidden+=1
        if self.hidden:return
        if tag in {'p','div','br','tr','li','h1','h2','h3','h4','pre','blockquote'}:self.parts.append('\n')
        elif tag in {'td','th'}:self.parts.append('\t')
    def handle_endtag(self,tag):
        if tag in {'head','style','script','noscript'}:
            self.hidden=max(0,self.hidden-1);return
        if not self.hidden and tag in {'p','div','tr','li','h1','h2','h3','h4','pre','blockquote'}:self.parts.append('\n')
    def handle_data(self,data):
        if not self.hidden:self.parts.append(data)
def mail_body_text(body):
    """Never truncates or samples; the unchanged raw JSON is separately hashed."""
    if isinstance(body,str):return body
    if not isinstance(body,dict) or not isinstance(body.get('content'),str):raise ValueError('mail_full_body_not_text')
    raw=body['content']
    if body.get('contentType','').casefold()!='html':return raw
    parser=_Body();parser.feed(raw);parser.close();lines=[]
    for line in ''.join(parser.parts).replace('\r\n','\n').replace('\r','\n').split('\n'):
        if not line.strip():continue
        # Only formatting whitespace changes; no word, number or punctuation
        # is dropped. Inline tags do not introduce invented spaces.
        lines.extend(textwrap.wrap(line,width=180,break_long_words=False,break_on_hyphens=False,replace_whitespace=True,drop_whitespace=True))
    return '\n'.join(lines)
