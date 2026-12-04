"""Copy the data tables of the Pune CMP (October 2024) out of its text.  Run:  python3 scripts/pune_cmp_tables.py <report.txt> <out.txt>
ponytail: line-based, columns are not kept apart and nothing is checked by hand; open the PDF page before using a figure."""
import re, sys
pages = open(sys.argv[1], errors='ignore').read().split('\f')
cap = re.compile(r'^\s*Table\s+(\d-\d+)\s*[|I]\s*(.{6,})$')
out, done = ['# Pune CMP October 2024: tables, extracted by script, unchecked. "page" = PDF page.'], set()
for i in range(59, 260):
    lines = [re.sub(r'\s+', ' ', l).strip() for l in (pages[i] + '\n' + pages[i + 1]).split('\n')]
    here = len([l for l in pages[i].split('\n')])
    for k, l in enumerate(lines[:here]):
        m = cap.match(l)
        if not m or '....' in l or m[1] in done: continue
        done.add(m[1]); block = [f'\n## Table {m[1]} (page {i + 1}) {m[2]}']
        for row in lines[k + 1:k + 60]:
            if cap.match(row): break
            if not row or row.startswith(('FINAL REPORT', 'Updation/Revision', 'for Pune Metro', 'Page ')): continue
            if len(row) > 95 and len(re.findall(r'\d', row)) < 6: break   # a paragraph of prose
            block.append(row)
        out += block
open(sys.argv[2], 'w').write('\n'.join(out) + '\n'); print(len(done), 'tables')
