#!/usr/bin/env python3
"""Сверка сметы и КС-2: сопоставление позиций, количеств и сумм.

Читает два файла (xlsx/xls/csv), находит общие позиции по ключевой колонке,
сравнивает числовые и текстовые поля, пишет отчёт в Excel.

Пример:
    python sverka.py --plan smeta.xlsx --fact ks2.xlsx --out report.xlsx
    python sverka.py --plan smeta.xlsx --fact ks2.xlsx --key "Код" --tolerance 0.01
"""
from __future__ import annotations

import argparse
import csv
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import pandas as pd
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter

KEY_HINTS = ("код", "№", "позиц", "наимен", "назван", "работ", "материал")
NUM_HINTS = ("кол", "объ", "цена", "сумм", "стоим", "итог", "всего")
TOL = 0.011


def norm(value: Any) -> str:
    if value is None:
        return ""
    s = str(value).replace("\xa0", " ").strip().lower()
    return re.sub(r"\s+", " ", s)


def to_num(value: Any) -> float | None:
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value) if pd.notna(value) else None
    s = str(value).replace("\xa0", "").replace(" ", "").replace("₽", "").replace("р.", "")
    s = s.replace(",", ".")
    s = re.sub(r"[^0-9.\-]", "", s)
    if s in ("", "-", ".", "-."):
        return None
    try:
        return float(s)
    except ValueError:
        return None


def read_table(path: Path, sheet: str | int | None) -> pd.DataFrame:
    suffix = path.suffix.lower()
    if suffix in (".xlsx", ".xlsm", ".xls"):
        df = pd.read_excel(path, sheet_name=sheet if sheet is not None else 0, header=0, dtype=object)
    elif suffix == ".csv":
        raw = path.read_bytes()
        text = None
        for enc in ("utf-8-sig", "cp1251", "utf-8"):
            try:
                text = raw.decode(enc)
                break
            except UnicodeDecodeError:
                continue
        if text is None:
            raise SystemExit(f"Не удалось определить кодировку CSV: {path}")
        sample = text[:4096]
        try:
            dialect = csv.Sniffer().sniff(sample, delimiters=";,\t")
            sep = dialect.delimiter
        except csv.Error:
            sep = ";" if sample.count(";") > sample.count(",") else ","
        from io import StringIO

        df = pd.read_csv(StringIO(text), sep=sep, dtype=object)
    else:
        raise SystemExit(f"Неподдерживаемый формат: {path.suffix}. Нужен xlsx, xls или csv.")
    df.columns = [str(c).strip() for c in df.columns]
    df = df.dropna(how="all").reset_index(drop=True)
    return df


def pick_key(df: pd.DataFrame, wanted: str | None) -> str:
    if wanted:
        for col in df.columns:
            if norm(col) == norm(wanted):
                return col
        raise SystemExit(f"Колонка «{wanted}» не найдена. Есть: {', '.join(map(str, df.columns))}")
    for hint in KEY_HINTS:
        for col in df.columns:
            if hint in norm(col):
                return col
    return df.columns[0]


def common_fields(plan: pd.DataFrame, fact: pd.DataFrame, key: str) -> list[str]:
    out = []
    fact_map = {norm(c): c for c in fact.columns}
    for col in plan.columns:
        if norm(col) == norm(key):
            continue
        other = fact_map.get(norm(col))
        if other:
            out.append(col)
    return out


def is_numeric_col(plan: pd.DataFrame, fact: pd.DataFrame, col: str) -> bool:
    if not any(h in norm(col) for h in NUM_HINTS):
        return False
    sample = pd.concat([plan[col], fact[col]]).dropna().head(30)
    if sample.empty:
        return False
    ok = sum(1 for v in sample if to_num(v) is not None)
    return ok >= max(3, len(sample) * 0.6)


@dataclass
class Row:
    key: str
    name: str
    values: dict[str, Any] = field(default_factory=dict)


@dataclass
class Diff:
    key: str
    name: str
    field: str
    plan: Any
    fact: Any
    delta: float | None
    status: str


def build_index(df: pd.DataFrame, key: str) -> dict[str, Row]:
    idx: dict[str, Row] = {}
    name_col = None
    for hint in ("наимен", "назван", "работ", "материал"):
        for col in df.columns:
            if hint in norm(col):
                name_col = col
                break
        if name_col:
            break
    for _, r in df.iterrows():
        k = norm(r.get(key))
        if not k:
            continue
        idx[k] = Row(key=str(r.get(key)).strip(), name=str(r.get(name_col) or "").strip(), values=dict(r))
    return idx


def compare(plan: pd.DataFrame, fact: pd.DataFrame, key: str, tol: float) -> tuple[list[Diff], list[Row], list[Row], int]:
    p_idx = build_index(plan, key)
    f_idx = build_index(fact, key)
    fields = common_fields(plan, fact, key)
    numeric = {c: is_numeric_col(plan, fact, c) for c in fields}
    fact_cols = {norm(c): c for c in fact.columns}

    diffs: list[Diff] = []
    only_plan: list[Row] = []
    only_fact: list[Row] = []
    matched = 0

    for k in p_idx.keys() | f_idx.keys():
        pr, fr = p_idx.get(k), f_idx.get(k)
        if pr and not fr:
            only_plan.append(pr)
            continue
        if fr and not pr:
            only_fact.append(fr)
            continue
        assert pr and fr
        matched += 1
        for col in fields:
            fc = fact_cols[norm(col)]
            pv, fv = pr.values.get(col), fr.values.get(fc)
            if numeric[col]:
                pn, fn = to_num(pv), to_num(fv)
                if pn is None and fn is None:
                    continue
                if pn is None or fn is None:
                    diffs.append(Diff(pr.key, pr.name, col, pv, fv, None, "не число"))
                elif abs(pn - fn) > tol:
                    diffs.append(Diff(pr.key, pr.name, col, pv, fv, round(fn - pn, 2), "расхождение"))
            else:
                if norm(pv) != norm(fv):
                    diffs.append(Diff(pr.key, pr.name, col, pv, fv, None, "расхождение"))
    return diffs, only_plan, only_fact, matched


def style_header(ws, widths: list[int]) -> None:
    fill = PatternFill("solid", fgColor="1F4E3D")
    font = Font(color="FFFFFF", bold=True, size=11)
    for i, width in enumerate(widths, start=1):
        cell = ws.cell(row=1, column=i)
        cell.fill = fill
        cell.font = font
        cell.alignment = Alignment(vertical="center", wrap_text=True)
        ws.column_dimensions[get_column_letter(i)].width = width
    ws.freeze_panes = "A2"
    ws.row_dimensions[1].height = 28


def write_report(path: Path, diffs: list[Diff], only_plan: list[Row], only_fact: list[Row], matched: int,
                 plan: pd.DataFrame, fact: pd.DataFrame, key: str) -> None:
    wb = Workbook()
    ws = wb.active
    ws.title = "Сводка"

    num_cols = [c for c in common_fields(plan, fact, key) if is_numeric_col(plan, fact, c)]
    sum_cols = [c for c in num_cols if "сумм" in norm(c) or "стоим" in norm(c) or "итог" in norm(c)]

    rows = [
        ("Позиций в смете", len(build_index(plan, key))),
        ("Позиций в КС-2", len(build_index(fact, key))),
        ("Сопоставлено", matched),
        ("Строк с расхождениями", len({d.key for d in diffs})),
        ("Только в смете", len(only_plan)),
        ("Только в КС-2", len(only_fact)),
    ]
    ws.append(["Показатель", "Значение"])
    for r in rows:
        ws.append(list(r))
    if sum_cols:
        ws.append([])
        ws.append(["Сумма по колонке", "Смета", "КС-2", "Разница"])
        for col in sum_cols:
            p_sum = sum(to_num(v) or 0 for v in plan[col])
            f_sum = sum(to_num(v) or 0 for v in fact[col])
            ws.append([col, round(p_sum, 2), round(f_sum, 2), round(f_sum - p_sum, 2)])
    style_header(ws, [34, 18, 18, 18])

    bad_fill = PatternFill("solid", fgColor="FDE9E7")
    miss_fill = PatternFill("solid", fgColor="FFF4D6")

    if diffs:
        ws2 = wb.create_sheet("Расхождения")
        ws2.append(["Код", "Позиция", "Поле", "Смета", "КС-2", "Разница", "Статус"])
        for d in diffs:
            ws2.append([d.key, d.name, d.field, d.plan, d.fact, d.delta, d.status])
            for cell in ws2[ws2.max_row]:
                cell.fill = bad_fill
        style_header(ws2, [14, 40, 22, 16, 16, 14, 16])

    for title, items in (("Только в смете", only_plan), ("Только в КС-2", only_fact)):
        if not items:
            continue
        ws3 = wb.create_sheet(title)
        cols = [key] + [c for c in plan.columns if norm(c) != norm(key)][:6]
        ws3.append(cols)
        for row in items:
            ws3.append([row.values.get(c) for c in cols])
            for cell in ws3[ws3.max_row]:
                cell.fill = miss_fill
        style_header(ws3, [14] + [22] * (len(cols) - 1))

    wb.save(path)


def main() -> int:
    ap = argparse.ArgumentParser(description="Сверка сметы и КС-2/КС-3")
    ap.add_argument("--plan", required=True, help="файл сметы (xlsx/xls/csv)")
    ap.add_argument("--fact", required=True, help="файл КС-2 или факта (xlsx/xls/csv)")
    ap.add_argument("--out", default="sverka-report.xlsx", help="куда сохранить отчёт")
    ap.add_argument("--key", default=None, help="ключевая колонка: код или наименование")
    ap.add_argument("--sheet-plan", default=None, help="лист сметы (имя или номер)")
    ap.add_argument("--sheet-fact", default=None, help="лист КС-2 (имя или номер)")
    ap.add_argument("--tolerance", type=float, default=TOL, help="допуск по числам, по умолчанию 0.01")
    args = ap.parse_args()

    plan_path, fact_path = Path(args.plan), Path(args.fact)
    for p in (plan_path, fact_path):
        if not p.exists():
            raise SystemExit(f"Файл не найден: {p}")

    plan = read_table(plan_path, args.sheet_plan)
    fact = read_table(fact_path, args.sheet_fact)
    key = pick_key(plan, args.key)
    if args.key and key not in fact.columns:
        for col in fact.columns:
            if norm(col) == norm(key):
                key = col
                break
        else:
            raise SystemExit(f"В файле КС-2 нет колонки «{args.key}»")

    diffs, only_plan, only_fact, matched = compare(plan, fact, key, args.tolerance)
    out = Path(args.out)
    write_report(out, diffs, only_plan, only_fact, matched, plan, fact, key)

    print(f"Смета: {len(build_index(plan, key))} поз., КС-2: {len(build_index(fact, key))} поз.")
    print(f"Сопоставлено: {matched}, расхождений: {len(diffs)}, только в смете: {len(only_plan)}, только в КС-2: {len(only_fact)}")
    print(f"Отчёт: {out.resolve()}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
