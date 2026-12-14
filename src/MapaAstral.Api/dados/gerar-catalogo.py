import csv, hashlib, json, pathlib, sys, zipfile

uf_by_code = dict(zip(
    "11 12 13 14 15 16 17 21 22 23 24 25 26 27 28 29 31 32 33 35 41 42 43 50 51 52 53".split(),
    "RO AC AM RR PA AP TO MA PI CE RN PB PE AL SE BA MG ES RJ SP PR SC RS MS MT GO DF".split(),
))
zones = dict(zip(
    "RO AC RR AP TO MA PI CE RN PB PE AL SE BA MG ES RJ SP PR SC RS MS MT GO DF".split(),
    "Porto_Velho Rio_Branco Boa_Vista Belem Araguaina Fortaleza Fortaleza Fortaleza Fortaleza Fortaleza Recife Maceio Maceio Bahia Sao_Paulo Sao_Paulo Sao_Paulo Sao_Paulo Sao_Paulo Sao_Paulo Sao_Paulo Campo_Grande Cuiaba Sao_Paulo Sao_Paulo".split(),
))
special = {"AM": ("America/Manaus", "America/Eirunepe"), "PA": ("America/Belem", "America/Santarem")}

def inside_ring(x, y, ring):
    inside = False
    a, b = ring[-1][:2]
    for c, d, *_ in ring:
        if (b > y) != (d > y) and x < (c-a)*(y-b)/(d-b)+a:
            inside = not inside
        a, b = c, d
    return inside

def as_polygons(geometry):
    cs = geometry["coordinates"]
    return [cs] if geometry["type"] == "Polygon" else cs

def in_polygon(lon, lat, polygon):
    return inside_ring(lon, lat, polygon[0]) and not any(inside_ring(lon, lat, h) for h in polygon[1:])

def load_geo(source):
    with zipfile.ZipFile(source) as z, z.open("combined.json") as f:
        data = json.load(f)
    ids = {item for pair in special.values() for item in pair}
    return {f["properties"]["tzid"]: as_polygons(f["geometry"]) for f in data["features"] if f["properties"]["tzid"] in ids}

def catalog(folder):
    geo = load_geo(folder / "timezones.geojson.zip")
    rows, unresolved = [], []
    with (folder / "municipios.csv").open(encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            code, nome = r["codigo_ibge"], r["nome"]
            uf = uf_by_code[r["codigo_uf"]]
            lat, lon = float(r["latitude"]), float(r["longitude"])
            if code=="2605459":
                fuso="America/Noronha"
            elif uf in special:
                found=[k for k in special[uf] if any(in_polygon(lon,lat,p) for p in geo[k])]
                if len(found)!=1:
                    unresolved.append((code,nome,uf,lat,lon,found))
                    continue
                fuso=found[0]
            else:
                fuso="America/"+zones[uf]
            rows.append({"Id":code,"Nome":nome,"Uf":uf,"Fuso":fuso,"Latitude":lat,"Longitude":lon})
    if unresolved:
        raise ValueError("Sedes que exigem revisão: "+repr(unresolved))
    assert len(rows)==len({r["Id"] for r in rows})==5571
    assert {r["Uf"] for r in rows}==set(uf_by_code.values())
    return sorted(rows,key=lambda r:r["Id"])

if __name__=="__main__":
    folder=pathlib.Path(sys.argv[1])
    checksums = {
        "municipios.csv": "22bd03d004361329f69ddfa3f6c99cd53012aa53972a172e10b141288ad0b1fe",
        "timezones.geojson.zip": "89dfbacb944fac18a2eb3be71f806c7486b791c01b61c0ce7ee3a7ee79dc1a61",
    }
    for file, expected in checksums.items():
        with (folder / file).open("rb") as source:
            actual = hashlib.file_digest(source, "sha256").hexdigest()
        if actual != expected:
            raise ValueError("Fonte diferente da versão registrada: " + file)
    records=catalog(folder)
    print(f"{len(records)} localidades: {len(set(r['Fuso'] for r in records))} fusos.")
    for f in ["municipios.csv","timezones.geojson.zip"]:
        print(f, hashlib.file_digest((folder/f).open("rb"),"sha256").hexdigest())
    pathlib.Path(sys.argv[2]).write_text(json.dumps(records,ensure_ascii=False,separators=(",",":"))+"\n",encoding="utf-8")
