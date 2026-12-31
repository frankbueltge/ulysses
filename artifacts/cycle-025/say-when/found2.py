"""The passages that came with the second state, looked up word for word in the texts they come from, as in found.py.

Usage: python -I found2.py <folder with the downloaded texts>    (writes data/quotes2.json and data/quotes2.js)
A passage that is not found stops the script.
"""
import sys, re, html, json, os
RAW = sys.argv[1].rstrip('/') + '/'; OUT = os.path.dirname(os.path.abspath(__file__)) + '/data/'; READ = '2026-12-31'
def text(f):
    b = open(RAW + f, 'rb').read()
    try: s = b.decode('utf-8')
    except UnicodeDecodeError: s = b.decode('cp1252', 'replace')
    if f.endswith(('html', 'xml')): s = html.unescape(re.sub(r'<[^>]+>', ' ' if 'tmf' not in f else '', re.sub(r'<script.*?</script>|<style.*?</style>', '', s, flags=re.S)))
    return flat(s)
def flat(s): return re.sub(r'\s+', ' ', re.sub(r'(?<=\w)-\s*\n\s*(?=[a-zà-ú])', '', s)).replace('\u200b', '')
RAIL = ('uel.txt', 'M. Soares da Silva and J. da Costa Silva, Geographia Opportuno Tempore, 2024', 'https://doi.org/10.5433/got.2024.v10.49878')
Q = {
 'whistle': (RAIL[0], 'pt', 'O Estado de São Paulo, 15 July 1972, quoted by M. Soares da Silva and J. da Costa Silva, 2024', RAIL[2],
   'acionaram seus apitos durante 5 minutos, pela última vez', 'blew their whistles for five minutes, for the last time'),
 'mb_primary': ('mb_atbd.txt', 'en', 'MapBiomas, Collection 10, appendix on deforestation and secondary vegetation, 2025', 'https://brasil.mapbiomas.org/wp-content/uploads/sites/4/2025/08/Deforestation-_-Secondary-Vegetation-Appendix-ATBD-Collection10-v1.pdf',
   'any natural vegetation mapped at the beginning of the input time series is regarded as Primary Vegetation', ''),
 'law_day': ('lei12651.html', 'pt', 'Brazil, Law 12,651 of 2012, article 3, IV', 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12651.htm',
   'ocupação antrópica preexistente a 22 de julho de 2008', 'human occupation from before 22 July 2008'),
 'later': ('conaveg_oct25.txt', 'pt', 'National Commission for the Recovery of Native Vegetation, minutes of 29 October 2025', 'https://www.gov.br/mma/pt-br/composicao/sbio/dflo/comissao-nacional-para-recuperacao-da-vegetacao-nativa-conaveg/ata-ii-reuniao-extraordinaria-conaveg-29-10-2025.pdf',
   'os indicadores de recuperação efetiva e permanência serão discutidos pela Conaveg em 2026 para uma segunda versão do sistema', 'the indicators of effective recovery and of permanence will be discussed by the commission in 2026 for a second version of the system'),
 'absent': ('lei14701.html', 'pt', 'Brazil, Law 14,701 of 2023, article 4', 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/L14701.htm',
   'A ausência da comunidade indígena em 5 de outubro de 1988', 'The absence of the Indigenous community on 5 October 1988'),
 'puyo_before': ('puyo.txt', 'es', 'Mandate of the Indigenous Peoples and Nations in Puyuk, 16 and 17 August 2026', 'https://www.repam.net/es/wp-content/uploads/2026/08/Mandato-de-los-Pueblos-y-Naciones-Indigenas-en-Puyuk-2026.pdf',
   'somos preexistentes a la creación de los Estados', 'we are older than the making of the states'),
}
# facts told in our words, each tied to the sentence it rests on
F = {
 'whistle_hour': (RAIL, 'As 19h30 do dia 10 de julho, as velhas locomotivas à lenha da EF Madeira-Mamoré acionaram seus apitos'),
 'no_year': (('inpe_uso.txt', 'INPE, the use of PRODES data, section 5.1, March 2026', 'https://data.inpe.br/wp-content/uploads/sites/3/2026/03/Uso-de-dados-Prodes-para-avaliar-conformidade-ambiental.pdf'), 'não foram mantidos os polígonos com a informação do ano em que ocorreu a supressão'),
 'fighting_then': (('lei14701.html', 'Brazil, Law 14,701 of 2023, article 4, paragraph 2', 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/L14701.htm'), 'salvo o caso de renitente esbulho devidamente comprovado'),
 'court_2023': (('agbr_stf.html', 'Agência Brasil, 18 December 2025', 'https://agenciabrasil.ebc.com.br/justica/noticia/2025-12/stf-derruba-tese-do-marco-temporal-para-demarcacao-de-terras-indigenas'), 'Em 2023, o STF considerou que o marco temporal é inconstitucional'),
 'peoples': (RAIL, 'como os Karitiana, Kawahib e Karipuna –, perdendo territórios ancestrais'),
 'closed_1971': (('ufu.txt', 'another study, Campo-Território, 2010', 'https://seer.ufu.br/index.php/campoterritorio/article/view/11934'), 'sendo por fim desativada, no dia 1º de julho de 1971'),
 'court': (('agbr_stf.html', 'Agência Brasil, 18 December 2025', 'https://agenciabrasil.ebc.com.br/justica/noticia/2025-12/stf-derruba-tese-do-marco-temporal-para-demarcacao-de-terras-indigenas'), 'reconhecer a inconstitucionalidade do marco temporal para demarcação de terras indígenas'),
 'senate': (('agbr_stf.html', 'the same report', 'https://agenciabrasil.ebc.com.br/justica/noticia/2025-12/stf-derruba-tese-do-marco-temporal-para-demarcacao-de-terras-indigenas'), 'o Senado Federal aprovou, na semana passada, a proposta de Emenda à Constituição (PEC) 48/23'),
 'first_version': (('mma1.html', 'Ministry of the Environment and Climate Change of Brazil, 11 December 2026', 'https://www.gov.br/mma/pt-br/noticias/brasil-tem-8-3-milhoes-de-hectares-em-processo-de-recuperacao-da-vegetacao-nativa'), 'lançado em sua primeira versão na cerimônia desta sexta-feira'),
 'draws_on_the_second_book': (('mma1.html', 'Ministry of the Environment and Climate Change of Brazil, 11 December 2026', 'https://www.gov.br/mma/pt-br/noticias/brasil-tem-8-3-milhoes-de-hectares-em-processo-de-recuperacao-da-vegetacao-nativa'), 'Os dados do TerraClass também subsidiam o monitoramento da recuperação da vegetação nativa pelo'),
 'aim': (('mma1.html', 'Ministry of the Environment and Climate Change of Brazil, 11 December 2026', 'https://www.gov.br/mma/pt-br/noticias/brasil-tem-8-3-milhoes-de-hectares-em-processo-de-recuperacao-da-vegetacao-nativa'), 'meta de recuperar 12 milhões de hectares até 2030'),
 'worked_from_the_second_book': (('wang_ms.txt', 'Wang and others, Nature Sustainability, 2020, accepted manuscript', 'https://eprints.whiterose.ac.uk/id/eprint/156696/'), 'TERRACLASS, we computed the areas of secondary and primary forest cleared annually'),
 'count_begins': (('inpe_uso.txt', 'INPE, the use of PRODES data, section 5.1, March 2026', 'https://data.inpe.br/wp-content/uploads/sites/3/2026/03/Uso-de-dados-Prodes-para-avaliar-conformidade-ambiental.pdf'), 'O Prodes teve início em 1988'),
 'traced': (('inpe_uso.txt', 'INPE, the use of PRODES data, section 5.1, March 2026', 'https://data.inpe.br/wp-content/uploads/sites/3/2026/03/Uso-de-dados-Prodes-para-avaliar-conformidade-ambiental.pdf'), 'na primeira década os mapas foram gerados empregando imagens em papel fotográfico. Os polígonos de supressão eram delimitados visualmente em papel vegetal sobre as imagens'),
 'printed_scale': (('inpe_uso.txt', 'INPE, the use of PRODES data, section 5.1, March 2026', 'https://data.inpe.br/wp-content/uploads/sites/3/2026/03/Uso-de-dados-Prodes-para-avaliar-conformidade-ambiental.pdf'), 'O mapeamento teve início com imagens impressas, em escala de 1:250.000'),
 'not_revised': (('inpe_uso.txt', 'INPE, the use of PRODES data, quick guide, March 2026', 'https://data.inpe.br/wp-content/uploads/sites/3/2026/03/Uso-de-dados-Prodes-para-avaliar-conformidade-ambiental.pdf'), 'Dados que não serão revisados pelo Canal de atendimento'),
 'not_revised_2007': (('inpe_uso.txt', 'INPE, the use of PRODES data, quick guide, under the same heading, March 2026', 'https://data.inpe.br/wp-content/uploads/sites/3/2026/03/Uso-de-dados-Prodes-para-avaliar-conformidade-ambiental.pdf'), 'O mesmo se aplica aos polígonos das bases: Máscara de desmatamento acumulado até 2007 (para a Amazônia)'),
 'yearly_begins': (('mb_atbd.txt', 'MapBiomas, Collection 10, appendix, 2025', 'https://brasil.mapbiomas.org/wp-content/uploads/sites/4/2025/08/Deforestation-_-Secondary-Vegetation-Appendix-ATBD-Collection10-v1.pdf'), 'The time series (1985-2024) was used as input data'),
}
out, facts, bad = {}, {}, []
for k, (f, lang, who, url, orig, en) in Q.items():
    ok = flat(orig) in text(f); bad += [] if ok else [k]; out[k] = {'who': who, 'url': url, 'lang': lang, 'text': orig, 'en': en, 'found': ok, 'read': READ}
for k, ((f, who, url), orig) in F.items():
    ok = flat(orig) in text(f); bad += [] if ok else [k]; facts[k] = {'who': who, 'url': url, 'rests_on': orig, 'found': ok, 'read': READ}
json.dump({'quotes': out, 'facts': facts}, open(OUT + 'quotes2.json', 'w'), ensure_ascii=False, indent=1)
open(OUT + 'quotes2.js', 'w').write('Object.assign(window.D.quotes,' + json.dumps(out, ensure_ascii=False) + ');\n'); print(len(Q), 'passages and', len(F), 'facts,', len(bad), 'not found', bad); sys.exit(1 if bad else 0)
