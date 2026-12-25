import json
from pathlib import Path
import shutil
import subprocess
import sys
import unittest
from ocr_verify import compare, parse_words

HEADER="level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext"
def row(conf,text,level=5):
    return f"{level}\t1\t1\t1\t1\t1\t0\t0\t10\t10\t{conf}\t{text}"
def words(*tokens):
    return [{"text":x,"confidence":95.0} for x in tokens]


class OCRTests(unittest.TestCase):
    def test_word_rows_only(self):
        data=HEADER+"\n"+row(-1,"",1)+"\n"+row("95.5","AB7C")
        self.assertEqual(parse_words(data),[{"text":"AB7C","confidence":95.5}])
    def test_case_sensitive_exact_match(self):
        report=compare("ITEM AB7C",words("ITEM","AB7C"))
        self.assertEqual(report["word_errors"],0)
        self.assertEqual(report["mean_ocr_confidence"],95)
    def test_high_confidence_can_be_wrong(self):
        report=compare("AB7C",words("ABIC"))
        self.assertEqual(report["word_error_rate"],1)
        self.assertEqual(report["alignment"][0]["confidence"],95.0)
    def test_decimal_error_important(self):
        report=compare("TOTAL 30.00",words("TOTAL","3.0"))
        self.assertEqual(report["word_errors"],1)
        self.assertEqual(report["alignment"][1]["ocr"],"3.0")
    def test_insert_delete(self):
        self.assertEqual(compare("one two",words("one"))["word_errors"],1)
        self.assertEqual(compare("one",words("one","two"))["word_errors"],1)
    def test_empty_ocr(self):
        report=compare("reference",[])
        self.assertEqual(report["word_error_rate"],1)
        self.assertIsNone(report["mean_ocr_confidence"])
    def test_empty_reference_fail(self):
        with self.assertRaises(ValueError):
            compare(" ",words("one"))
    def test_malformed_tsv(self):
        with self.assertRaises(ValueError):
            parse_words(HEADER+"\n"+"5\t1")
    def test_invalid_confidence(self):
        for conf in ("NaN","inf","-1","101","not-a-number"):
            with self.subTest(conf=conf),self.assertRaises(ValueError):
                parse_words(HEADER+"\n"+row(conf,"X"))
    def test_no_header(self):
        with self.assertRaises(ValueError):
            parse_words("NOT TSV")
    def test_limits(self):
        with self.assertRaises(ValueError):
            compare("x "*501,words("x"))
    def test_whitespace_normalization_not_case_normalization(self):
        self.assertEqual(compare("a\n\tB",words("a","B"))["word_errors"],0)
        self.assertEqual(compare("a B",words("a","b"))["word_errors"],1)
    @unittest.skipUnless(shutil.which("tesseract"),"optional real Tesseract test")
    def test_actual_clean_cli(self):
        root=Path(__file__).resolve().parent
        languages=subprocess.run(["tesseract","--list-langs"],capture_output=True,text=True,check=True)
        if "eng" not in languages.stdout.splitlines():
            self.skipTest("English language data unavailable")
        p=subprocess.run([sys.executable,str(root/"ocr_verify.py"),str(root/"fixtures/clean.png"),
                        "--expected",str(root/"fixtures/expected.txt"),"--json"],capture_output=True,text=True,check=True)
        report=json.loads(p.stdout)
        self.assertEqual(report["word_errors"],0)
        self.assertEqual(report["reference_tokens"],9)
        self.assertGreater(report["mean_ocr_confidence"],0)


if __name__=="__main__":
    unittest.main()
