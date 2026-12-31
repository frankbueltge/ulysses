"""Every passage the page quotes, looked up word for word in the text it comes from.

Usage: python -I found.py <folder with the downloaded texts>    (writes data/quotes.json; the texts are not in the repository)
A passage that is not found stops the script. Line breaks, end-of-line hyphens and repeated spaces are ignored; nothing else is.
"""
import sys, re, html, json, os
RAW = sys.argv[1].rstrip('/') + '/'; OUT = os.path.dirname(os.path.abspath(__file__)) + '/data/quotes.json'; READ = '2026-12-31'
def text(f):
    b = open(RAW + f, 'rb').read()
    try: s = b.decode('utf-8')
    except UnicodeDecodeError: s = b.decode('cp1252', 'replace')
    if f.endswith(('html', 'htm', 'xml')): s = html.unescape(re.sub(r'<[^>]+>', ' ' if 'tmf' not in f and 'boulton' not in f else '', re.sub(r'<script.*?</script>|<style.*?</style>', '', s, flags=re.S)))
    return flat(re.sub(r'\[\[p\d+\]\]', ' ', s))
def flat(s): return re.sub(r'\s+', ' ', re.sub(r'(?<=\w)-\s*\n\s*(?=[a-zà-ú])', '', s)).replace('\u200b', '')
Q = {
 'inpe': ('inpe_uso.txt', 'pt', 'INPE, the use of PRODES data, answer 8, March 2026', 'https://data.inpe.br/wp-content/uploads/sites/3/2026/03/Uso-de-dados-Prodes-para-avaliar-conformidade-ambiental.pdf',
   'quando uma área é registrada como supressão pelo sistema, o polígono passa a integrar o mapa de supressão de forma permanente, ainda que posteriormente ocorra regeneração da vegetação',
   'when an area is registered by the system as cleared, the polygon becomes part of the map of clearing permanently, even if the vegetation later regenerates'),
 'inpe_primary': ('inpe_uso.txt', 'pt', 'INPE, the use of PRODES data, answer 1, March 2026', 'https://data.inpe.br/wp-content/uploads/sites/3/2026/03/Uso-de-dados-Prodes-para-avaliar-conformidade-ambiental.pdf',
   'inventário de perda de floresta primária', 'inventory of the loss of primary forest'),
 'terraclass': ('tc_nota24.txt', 'pt', 'INPE and Embrapa, technical note on TerraClass, 2024', 'https://data.inpe.br/wp-content/uploads/2024/08/Nota-Tecnica-TerraClass_Lancamento.pdf',
   'sofreram corte raso, em algum momento da série histórica do Prodes e, ao serem abandonadas, entraram em processo de regeneração da cobertura natural',
   'were clear-cut at some moment of the PRODES series and, on being abandoned, entered a process of regeneration of the natural cover'),
 'mma': ('mma1.html', 'pt', 'Ministry of the Environment and Climate Change of Brazil, 11 December 2026', 'https://www.gov.br/mma/pt-br/noticias/brasil-tem-8-3-milhoes-de-hectares-em-processo-de-recuperacao-da-vegetacao-nativa',
   'são consideradas áreas em regeneração que contam com proteção legal', 'areas in regeneration are counted that have legal protection'),
 'mma_number': ('mma1.html', 'pt', 'the same page', 'https://www.gov.br/mma/pt-br/noticias/brasil-tem-8-3-milhoes-de-hectares-em-processo-de-recuperacao-da-vegetacao-nativa',
   '8,3 milhões de hectares em processo de recuperação da vegetação nativa', '8.3 million hectares in the process of recovery of native vegetation'),
 'fao': ('fao.txt', 'en', 'FAO, Global Forest Resources Assessment 2025, terms and definitions', 'https://openknowledge.fao.org/server/api/core/bitstreams/a6e225da-4a31-4e06-818d-ca3aeadfd635/content',
   'Land spanning more than 0.5 hectares with trees higher than 5 meters and a canopy cover of more than 10 percent, or trees able to reach these thresholds in situ', ''),
 'eu': ('eudr.xhtml', 'en', 'Regulation (EU) 2023/1115, article 2 (13)', 'https://eur-lex.europa.eu/eli/reg/2023/1115/oj',
   'produced on land that has not been subject to deforestation after 31 December, 2020', ''),
 'jrc': ('tmf.xml', 'en', 'Vancutsem and others, Science Advances, 2021', 'https://doi.org/10.1126/sciadv.abe1603',
   'tree cover regrowth (visible for at least 3 years) after a full removal of tree cover that has remained without regrowing trees for at least 2.5 years', ''),
 'poorter': ('poorter.txt', 'en', 'Poorter and others, Science, 2021', 'https://doi.org/10.1126/science.abh3629',
   'Recovery to 90% of old-growth values is fastest for soil (<1 decade) and plant functioning (<2.5 decades), intermediate for structure and species diversity (2.5 to 6 decades), and slowest for biomass and species composition (>12 decades)', ''),
 'boulton_out': ('boulton.html', 'en', 'Boulton, Lenton and Boers, Nature Climate Change, 2022', 'https://doi.org/10.1038/s41558-022-01287-8',
   'grid cells that have any human land use in them', ''),
 'boulton_fall': ('boulton.html', 'en', 'the same paper', 'https://doi.org/10.1038/s41558-022-01287-8',
   'The decrease in AR(1) before the early 2000s may also be linked to internal climate variability', ''),
 'puyo_restore': ('puyo.txt', 'es', 'Mandate of the Indigenous Peoples and Nations in Puyuk, 16 and 17 August 2026', 'https://www.repam.net/es/wp-content/uploads/2026/08/Mandato-de-los-Pueblos-y-Naciones-Indigenas-en-Puyuk-2026.pdf',
   'garantizar la reparación y restauración integral de nuestros territorios cuando han sido dañados o afectados', 'to guarantee the repair and full restoration of our territories when they have been damaged or affected'),
 'puyo_follow': ('puyo.txt', 'es', 'the same Mandate, section 5', 'https://www.repam.net/es/wp-content/uploads/2026/08/Mandato-de-los-Pueblos-y-Naciones-Indigenas-en-Puyuk-2026.pdf',
   'se realizará a través de las estructuras propias de representación de los Pueblos Indígenas', 'will be carried out through the Indigenous peoples’ own structures of representation'),
 'xipaya': ('xipaya.html', 'pt', 'Katyana Xipaya, Indigenous leader and entrepreneur, Belém, July 2025', 'https://www.cnnbrasil.com.br/economia/ninguem-pode-falar-pelos-indigenas-diz-lideranca-xipaya-sobre-cop30/',
   'Ninguém pode falar por nós indígenas, mas nós podemos falar pelo planeta', 'Nobody can speak for us Indigenous people, but we can speak for the planet'),
 'brando': ('annrev.txt', 'en', 'Brando and others, Annual Review of Environment and Resources, 2025', 'https://doi.org/10.1146/annurev-environ-111522-112804',
   'even where ecological conditions permit recovery, human decisions ultimately determine outcomes', ''),
 'stechow_state': ('again_zas51.txt', 'en', 'Arnim von Stechow, ZAS Papers in Linguistics 17, 2000', 'https://doi.org/10.21248/zaspil.17.2000.51',
   'the window is presupposed to have been open in the past, but neither Fritz nor anyone else need have opened it', ''),
 'wang': ('wang.html', 'en', 'Wang and others, Nature Sustainability, 2020', 'https://eprints.whiterose.ac.uk/id/eprint/156696/',
   'the proportion of total forest loss accounted for by secondary forests rose from (37 ± 3)% in 2000 to (72 ± 5)% in 2014', ''),
 'inpe_base': ('inpe_uso.txt', 'pt', 'INPE, the use of PRODES data, answer 7, March 2026', 'https://data.inpe.br/wp-content/uploads/sites/3/2026/03/Uso-de-dados-Prodes-para-avaliar-conformidade-ambiental.pdf',
   'Esses dados servem de base para acordos setoriais', 'These data serve as the basis for agreements of whole trades'),
 'mapbiomas_loss': ('mb_atbd.txt', 'en', 'MapBiomas, Collection 10, appendix on deforestation and secondary vegetation, 2025', 'https://brasil.mapbiomas.org/wp-content/uploads/sites/4/2025/08/Deforestation-_-Secondary-Vegetation-Appendix-ATBD-Collection10-v1.pdf',
   'Secondary Vegetation, Loss of Primary Vegetation, Loss of Secondary Vegetation and Regrowth', ''),
 'mapbiomas_mean': ('mb_fact.txt', 'pt', 'MapBiomas, fact sheet on the Amazon, September 2025', 'https://brasil.mapbiomas.org/wp-content/uploads/sites/4/2025/09/Factsheet-Amazonia_C10_15.09.pdf',
   'Perda média de veg. secundária: 237 mil ha/ano', 'mean loss of secondary vegetation: 237 thousand hectares a year'),
 'law_recover': ('l9985.htm', 'pt', 'Brazil, Law 9,985 of 2000, article 2, XIII', 'https://www.planalto.gov.br/ccivil_03/leis/l9985.htm',
   'a uma condição não degradada, que pode ser diferente de sua condição original', 'to a condition not degraded, which may be different from its original condition'),
 'law_restore': ('l9985.htm', 'pt', 'the same article, XIV', 'https://www.planalto.gov.br/ccivil_03/leis/l9985.htm',
   'o mais próximo possível da sua condição original', 'as close as possible to its original condition'),
}
out, bad = {}, []
for k, (f, lang, who, url, orig, en) in Q.items():
    ok = flat(orig) in text(f)
    if not ok: bad.append(k)
    out[k] = {'who': who, 'url': url, 'lang': lang, 'text': orig, 'en': en, 'found': ok, 'read': READ}
puyo = text('puyo.txt'); out['puyo_words'] = {'bosque_or_selva': len(re.findall(r'bosque|selva', puyo, re.I)), 'territorio': len(re.findall(r'territorio', puyo, re.I)), 'read': READ}
json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=1); print(len(Q), 'passages,', len(bad), 'not found', bad, out['puyo_words'])
sys.exit(1 if bad else 0)
