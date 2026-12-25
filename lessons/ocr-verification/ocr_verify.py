#!/usr/bin/env python3
"""Compare local Tesseract word predictions with known reference text."""
import argparse
import json
import math
from pathlib import Path
import re
import shutil
import subprocess
import sys

MAX_TOKENS = 500


def parse_words(tsv):
    """Read Tesseract TSV word-level rows; do not treat layout confidence -1 as a word."""
    lines = tsv.splitlines()
    header = "level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext"
    if not lines or lines[0] != header:
        raise ValueError("Not a Tesseract TSV document")
    words = []
    for n, line in enumerate(lines[1:], 2):
        columns = line.split("\t", 11)
        if len(columns) != 12:
            raise ValueError(f"Malformed TSV row {n}")
        if columns[0] != "5" or not columns[11].strip():
            continue
        try:
            confidence = float(columns[10])
        except ValueError:
            raise ValueError(f"Invalid OCR confidence on row {n}") from None
        if not math.isfinite(confidence) or not 0 <= confidence <= 100:
            raise ValueError(f"Invalid OCR confidence on row {n}")
        words.extend({"text": token, "confidence": confidence} for token in columns[11].split())
        if len(words) > MAX_TOKENS:
            raise ValueError(f"Lesson supports at most {MAX_TOKENS} detected tokens")
    return words


def compare(reference, observed):
    """Exact whitespace-token comparison with minimum edit distance."""
    expected = reference.split()
    actual = [w["text"] for w in observed]
    if not expected or len(expected) > MAX_TOKENS or len(actual) > MAX_TOKENS:
        raise ValueError(f"Use a reference containing 1–{MAX_TOKENS} tokens")
    n, m = len(expected), len(actual)
    costs = [[0]*(m+1) for _ in range(n+1)]
    for i in range(n+1):
        costs[i][0]=i
    for j in range(m+1):
        costs[0][j]=j
    for i in range(1,n+1):
        for j in range(1,m+1):
            costs[i][j]=min(
                costs[i-1][j]+1,
                costs[i][j-1]+1,
                costs[i-1][j-1]+(expected[i-1]!=actual[j-1]))
    i,j=n,m
    edits=[]
    while i or j:
        if i and j and costs[i][j]==costs[i-1][j-1]+(expected[i-1]!=actual[j-1]):
            op="match" if expected[i-1]==actual[j-1] else "substitution"
            edits.append({"operation":op,"expected":expected[i-1],"ocr":actual[j-1],
                          "confidence":observed[j-1]["confidence"]})
            i-=1;j-=1
        elif i and costs[i][j]==costs[i-1][j]+1:
            edits.append({"operation":"deletion","expected":expected[i-1],"ocr":None,"confidence":None})
            i-=1
        else:
            edits.append({"operation":"insertion","expected":None,"ocr":actual[j-1],
                          "confidence":observed[j-1]["confidence"]})
            j-=1
    edits.reverse()
    values=[w["confidence"] for w in observed]
    return {"reference_tokens":n,"ocr_tokens":m,"word_errors":costs[n][m],
            "word_error_rate":costs[n][m]/n,
            "mean_ocr_confidence":sum(values)/len(values) if values else None,
            "ocr_text":" ".join(actual),
            "alignment":edits}


def recognize(image, psm=6, language="eng"):
    path=Path(image).resolve()
    if not path.is_file():
        raise ValueError("Select an existing image file")
    if not re.fullmatch(r"[A-Za-z0-9_]+(?:\+[A-Za-z0-9_]+)*",language):
        raise ValueError("Invalid Tesseract language identifier")
    executable=shutil.which("tesseract")
    if not executable:
        raise ValueError("Tesseract is not installed or not on PATH")
    proc=subprocess.run([executable,str(path),"stdout","--psm",str(psm),"-l",language,"tsv"],
                        capture_output=True,text=True,encoding="utf-8",timeout=60)
    if proc.returncode!=0:
        raise ValueError(f"Tesseract failed (exit {proc.returncode}); verify image and language data")
    return parse_words(proc.stdout)


def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image")
    parser.add_argument("--expected",required=True,help="UTF-8 reference text file")
    parser.add_argument("--psm",type=int,choices=[3,6,7,11],default=6)
    parser.add_argument("--language",default="eng")
    parser.add_argument("--json",action="store_true",help="Output local JSON report")
    args=parser.parse_args(argv)
    try:
        reference=Path(args.expected).read_text(encoding="utf-8-sig")
        result=compare(reference,recognize(args.image,args.psm,args.language))
        if args.json:
            print(json.dumps(result,ensure_ascii=False,indent=2))
        else:
            print("OCR:",result["ocr_text"])
            print("Word errors:",result["word_errors"],"/",result["reference_tokens"])
            print("Word error rate: {:.1%}".format(result["word_error_rate"]))
            confidence=result["mean_ocr_confidence"]
            print("Mean detected-word confidence:",f"{confidence:.1f}/100" if confidence is not None else "unavailable")
            for row in result["alignment"]:
                if row["operation"]!="match":
                    conf=row["confidence"]; print(f"{row['operation']}: expected={row['expected']!r} OCR={row['ocr']!r} confidence={conf:.1f}/100" if conf is not None else f"{row['operation']}: expected={row['expected']!r} OCR={row['ocr']!r} confidence=unavailable")
            print("Confidence is not correctness. OCR text and reports may contain private information.")
        return 0
    except (OSError,UnicodeError,ValueError,subprocess.TimeoutExpired) as exc:
        print(f"FAIL: {exc}",file=sys.stderr)
        return 1


if __name__=="__main__":
    sys.exit(main())
