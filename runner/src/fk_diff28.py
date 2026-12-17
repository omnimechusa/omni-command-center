"""Exact changed-line evidence; equal spans are proved equal, never called read."""
import difflib,hashlib
def historical_delta(before,after,context=5):
    old=before.splitlines(keepends=True);new=after.splitlines(keepends=True);hunks=[];covered=set();changed=set();old_covered=set();old_changed=set();equal=[]
    for tag,a,b,c,d in difflib.SequenceMatcher(None,old,new,autojunk=False).get_opcodes():
        if tag=='equal':
            left=''.join(old[a:b]).encode();right=''.join(new[c:d]).encode()
            if left!=right:raise ValueError('equal_span_not_equal')
            equal.append({'beforeStart':a+1,'afterStart':c+1,'lines':b-a,'sha256':hashlib.sha256(left).hexdigest()});continue
        lo=max(0,c-context);hi=min(len(new),d+context)
        headings=[{'n':i+1,'text':line} for i,line in enumerate(new[:c]) if line.lstrip().startswith('#')][-3:]
        before_lo=max(0,a-context);before_hi=min(len(old),b+context)
        hunks.append({'operation':tag,'beforeLines':[{'n':i+1,'text':old[i]} for i in range(before_lo,before_hi)],
          'afterLines':[{'n':i+1,'text':new[i]} for i in range(lo,hi)],'precedingAfterHeadings':headings,
          'changedAfterLines':list(range(c+1,d+1)),'changedBeforeLines':list(range(a+1,b+1))})
        changed.update(range(c+1,d+1));covered.update(range(lo+1,hi+1))
        old_changed.update(range(a+1,b+1));old_covered.update(range(before_lo+1,before_hi+1))
    if not changed.issubset(covered) or not old_changed.issubset(old_covered):raise ValueError('changed_lines_not_all_covered')
    return {'hunks':hunks,'equalSpans':equal,'allChangedLinesIncluded':True,'equalSpansReviewedByModel':False,
      'beforeSHA256':hashlib.sha256(before.encode()).hexdigest(),'afterSHA256':hashlib.sha256(after.encode()).hexdigest()}
