import random
import sqlite3
from pathlib import Path

rng = random.Random(42)
products = [
    (1, 'Orbito', 'Orbito Mini'), (2, 'Orbito', 'Orbito Plus'),
    (3, 'Lunexa', 'Lunexa Go'), (4, 'Lunexa', 'Lunexa Air'),
    (5, 'Fablo', 'Fablo One'), (6, 'Piko', 'Piko Lite')
]
rows = []
for version in (203501, 203502):
    for product_id, brand, family in products:
        for geo in ('East', 'West', 'North', 'South'):
            for month in ('2035-01', '2035-02', '2035-03'):
                rows.append((len(rows)+1, product_id, version, geo, month, 50*rng.randint(10, 180)))

with sqlite3.connect(Path(__file__).with_name('demo.sqlite')) as db:
    db.executescript('''
        BEGIN;
        DROP TABLE IF EXISTS prg;
        DROP TABLE IF EXISTS product;
        CREATE TABLE product(id INTEGER PRIMARY KEY, brand TEXT, family TEXT);
        CREATE TABLE prg(id INTEGER PRIMARY KEY, product_id INTEGER REFERENCES product(id),
                         version INTEGER, geo TEXT, month TEXT, volume INTEGER,
                         UNIQUE(product_id, version, geo, month));
    ''')
    db.executemany('INSERT INTO product VALUES(?,?,?)', products)
    db.executemany('INSERT INTO prg VALUES(?,?,?,?,?,?)', rows)
print(len(rows), 'PRG rows')
