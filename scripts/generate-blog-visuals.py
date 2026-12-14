#!/usr/bin/env python3
"""
Générateur programmatique de visuels éditoriaux modernes en WebP léger pour Nichot Blog (FR & EN).
Combine les illustrations architecturales/éditoriales sur mesure avec des surcouches HTML/CSS/SVG
rendues via Chromium (Playwright) puis converties en WebP optimisé (< 90 Ko par image).
"""

import base64
import html
import io
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
ART_DIR = ROOT / "scripts" / "blog-artwork"
OUT_DIR = ROOT / "public" / "images" / "blog"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def art_data_uri(filename: str) -> str:
    raw = (ART_DIR / filename).read_bytes()
    b64 = base64.b64encode(raw).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"


def esc(val: str) -> str:
    return html.escape(val, quote=True)


BASE_CSS = """
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'DejaVu Sans', system-ui, -apple-system, sans-serif;
    -webkit-font-smoothing: antialiased;
    overflow: hidden;
  }
"""


def build_cover_html(spec: dict) -> str:
    bg_uri = art_data_uri(spec["artwork"])
    kpis_html = ""
    accents = ["#10b981", "#3b82f6", "#f59e0b"]
    for idx, k in enumerate(spec["kpis"][:3]):
        acc = accents[idx % 3]
        kpis_html += f"""
        <div class="kpi-pill">
          <span class="kpi-dot" style="background:{acc};"></span>
          <div class="kpi-body">
            <div class="kpi-label">{esc(k['label'])}</div>
            <div class="kpi-val">{esc(k['value'])}</div>
          </div>
        </div>
        """

    return f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
{BASE_CSS}
  .frame {{
    position: relative;
    width: 1200px;
    height: 630px;
    background: #0b1d35;
    overflow: hidden;
  }}
  .bg {{
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center 35%;
    filter: saturate(1.06) contrast(1.03);
  }}
  .scrim-top {{
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, rgba(8,22,42,0.58) 0%, rgba(8,22,42,0.08) 32%, rgba(8,22,42,0.18) 54%, rgba(7,20,38,0.92) 82%, rgba(6,17,33,0.97) 100%);
  }}
  .top-bar {{
    position: absolute;
    top: 28px;
    left: 36px;
    right: 36px;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }}
  .brand-pill {{
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 8px 16px;
    border-radius: 999px;
    background: rgba(15, 42, 74, 0.72);
    border: 1px solid rgba(255, 255, 255, 0.22);
    backdrop-filter: blur(10px);
    color: #ffffff;
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.06em;
  }}
  .brand-mark {{
    width: 24px;
    height: 24px;
    border-radius: 7px;
    background: linear-gradient(135deg, #0d9488, #10b981);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
    font-weight: 800;
    color: #ffffff;
  }}
  .meta-badges {{
    display: flex;
    align-items: center;
    gap: 10px;
  }}
  .cat-pill {{
    padding: 8px 16px;
    border-radius: 999px;
    background: rgba(13, 148, 136, 0.88);
    border: 1px solid rgba(153, 246, 228, 0.45);
    color: #ffffff;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }}
  .code-pill {{
    padding: 8px 14px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.92);
    color: #0f2a4a;
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 0.05em;
  }}
  .bottom-deck {{
    position: absolute;
    left: 36px;
    right: 36px;
    bottom: 28px;
    display: flex;
    flex-direction: column;
    gap: 16px;
  }}
  .title {{
    color: #ffffff;
    font-size: 36px;
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -0.02em;
    text-shadow: 0 2px 14px rgba(0, 0, 0, 0.45);
    max-width: 1060px;
  }}
  .subtitle {{
    color: rgba(226, 232, 240, 0.94);
    font-size: 17px;
    line-height: 1.38;
    max-width: 960px;
  }}
  .kpi-row {{
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 14px;
    margin-top: 2px;
  }}
  .kpi-pill {{
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 16px;
    border-radius: 14px;
    background: rgba(15, 35, 64, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.18);
    backdrop-filter: blur(12px);
  }}
  .kpi-dot {{
    width: 10px;
    height: 36px;
    border-radius: 999px;
    flex-shrink: 0;
  }}
  .kpi-label {{
    color: #99f6e4;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }}
  .kpi-val {{
    color: #ffffff;
    font-size: 21px;
    font-weight: 800;
    margin-top: 2px;
  }}
</style>
</head>
<body>
  <div class="frame">
    <img class="bg" src="{bg_uri}" alt="" />
    <div class="scrim-top"></div>
    <div class="top-bar">
      <div class="brand-pill">
        <span class="brand-mark">N</span>
        <span>NICHOT  |  2026 VERIFIED GUIDE</span>
      </div>
      <div class="meta-badges">
        <span class="cat-pill">{esc(spec['category'])}</span>
        <span class="code-pill">{esc(spec['code'])}</span>
      </div>
    </div>
    <div class="bottom-deck">
      <div class="title">{esc(spec['title'])}</div>
      <div class="subtitle">{esc(spec['subtitle'])}</div>
      <div class="kpi-row">
        {kpis_html}
      </div>
    </div>
  </div>
</body>
</html>"""


def build_chart_html(spec: dict) -> str:
    mode = spec["chart_type"]
    body_html = ""

    if mode == "bars":
        gradients = [
            "linear-gradient(90deg, #0d9488 0%, #10b981 100%)",
            "linear-gradient(90deg, #1d4ed8 0%, #3b82f6 100%)",
            "linear-gradient(90deg, #0f2a4a 0%, #334155 100%)",
            "linear-gradient(90deg, #d97706 0%, #f59e0b 100%)",
        ]
        max_val = max(b["pct"] for b in spec["bars"]) or 100
        rows_html = ""
        for idx, b in enumerate(spec["bars"]):
            w = max(7, round((b["pct"] / max_val) * 100, 1))
            grad = gradients[idx % len(gradients)]
            rows_html += f"""
            <div class="bar-card">
              <div class="bar-left">
                <div class="bar-title">{esc(b['label'])}</div>
                <div class="bar-sub">{esc(b['sub'])}</div>
              </div>
              <div class="bar-track-wrap">
                <div class="bar-track">
                  <div class="bar-fill" style="width:{w}%; background:{grad};"></div>
                </div>
              </div>
              <div class="bar-metric">{esc(b['metric'])}</div>
            </div>
            """
        body_html = f'<div class="bars-grid">{rows_html}</div>'

    elif mode == "steps":
        step_accents = ["#0f2a4a", "#1d4ed8", "#0d9488", "#d97706"]
        cards_html = ""
        steps = spec["steps"][:4]
        for idx, st in enumerate(steps):
            acc = step_accents[idx % 4]
            arrow = (
                '<div class="step-arrow"><svg width="24" height="24" viewBox="0 0 24 24" fill="none">'
                '<path d="M5 12H19M19 12L13 6M19 12L13 18" stroke="#0d9488" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
                "</svg></div>"
                if idx < len(steps) - 1
                else ""
            )
            cards_html += f"""
            <div class="step-card">
              <div class="step-top">
                <span class="step-num" style="background:{acc};">{idx + 1}</span>
                <span class="step-tag" style="color:{acc}; border-color:{acc}33; background:{acc}12;">{esc(st['tag'])}</span>
              </div>
              <div class="step-title">{esc(st['title'])}</div>
              <div class="step-detail">{esc(st['detail'])}</div>
            </div>
            {arrow}
            """
        body_html = f'<div class="steps-row">{cards_html}</div>'

    elif mode == "matrix":
        cols = spec["columns"][:4]
        th_html = "".join(f"<th>{esc(c)}</th>" for c in cols)
        tr_html = ""
        for row in spec["rows"]:
            tds = "".join(
                f'<td class="{"first-col" if ci == 0 else ""}">{esc(cell)}</td>'
                for ci, cell in enumerate(row[:4])
            )
            tr_html += f"<tr>{tds}</tr>"
        body_html = f"""
        <div class="matrix-card">
          <table>
            <thead><tr>{th_html}</tr></thead>
            <tbody>{tr_html}</tbody>
          </table>
        </div>
        """

    return f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
{BASE_CSS}
  .canvas {{
    width: 1200px;
    height: 540px;
    background: radial-gradient(circle at top right, #eef6ff 0%, #faf9f6 55%, #f0fdfa 100%);
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    border: 1px solid #e2e8f0;
  }}
  .header {{
    background: linear-gradient(120deg, #0b1d35 0%, #0f2a4a 60%, #134e4a 100%);
    padding: 20px 36px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    color: #ffffff;
  }}
  .kicker {{
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: #5eead4;
    text-transform: uppercase;
    margin-bottom: 4px;
  }}
  .h-title {{
    font-size: 24px;
    font-weight: 800;
    letter-spacing: -0.015em;
  }}
  .h-badge {{
    padding: 7px 14px;
    border-radius: 999px;
    background: rgba(255,255,255,0.12);
    border: 1px solid rgba(255,255,255,0.22);
    font-size: 12px;
    font-weight: 700;
    color: #e2e8f0;
    white-space: nowrap;
  }}
  .content {{
    padding: 24px 36px;
    flex: 1;
    display: flex;
    align-items: center;
  }}
  .bars-grid {{
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }}
  .bar-card {{
    display: grid;
    grid-template-columns: 390px 1fr 185px;
    align-items: center;
    gap: 20px;
    padding: 14px 20px;
    border-radius: 16px;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    box-shadow: 0 4px 14px rgba(15, 42, 74, 0.04);
  }}
  .bar-title {{
    font-size: 16px;
    font-weight: 800;
    color: #0f2a4a;
  }}
  .bar-sub {{
    font-size: 12.5px;
    color: #475569;
    margin-top: 3px;
  }}
  .bar-track {{
    height: 18px;
    border-radius: 999px;
    background: #f1f5f9;
    overflow: hidden;
    padding: 2px;
  }}
  .bar-fill {{
    height: 100%;
    border-radius: 999px;
  }}
  .bar-metric {{
    text-align: right;
    font-size: 18px;
    font-weight: 800;
    color: #0f2a4a;
  }}
  .steps-row {{
    width: 100%;
    display: flex;
    align-items: stretch;
    gap: 10px;
  }}
  .step-card {{
    flex: 1;
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 18px;
    padding: 20px 18px;
    box-shadow: 0 6px 18px rgba(15, 42, 74, 0.05);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }}
  .step-top {{
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }}
  .step-num {{
    width: 36px;
    height: 36px;
    border-radius: 12px;
    color: #ffffff;
    font-size: 17px;
    font-weight: 800;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }}
  .step-tag {{
    font-size: 11.5px;
    font-weight: 800;
    padding: 5px 10px;
    border-radius: 999px;
    border: 1px solid;
    white-space: nowrap;
  }}
  .step-title {{
    font-size: 17px;
    font-weight: 800;
    color: #0f2a4a;
    line-height: 1.25;
  }}
  .step-detail {{
    font-size: 13.5px;
    color: #475569;
    line-height: 1.48;
  }}
  .step-arrow {{
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }}
  .matrix-card {{
    width: 100%;
    border-radius: 18px;
    overflow: hidden;
    background: #ffffff;
    border: 1px solid #cbd5e1;
    box-shadow: 0 8px 22px rgba(15, 42, 74, 0.06);
  }}
  table {{
    width: 100%;
    border-collapse: collapse;
  }}
  thead tr {{
    background: linear-gradient(90deg, #0f766e 0%, #0d9488 100%);
    color: #ffffff;
  }}
  th {{
    text-align: left;
    padding: 14px 18px;
    font-size: 13.5px;
    font-weight: 800;
    letter-spacing: 0.02em;
  }}
  td {{
    padding: 15px 18px;
    font-size: 13.5px;
    color: #1e293b;
    border-top: 1px solid #e2e8f0;
  }}
  tbody tr:nth-child(even) {{
    background: #f8fafc;
  }}
  td.first-col {{
    font-weight: 800;
    color: #0f2a4a;
  }}
  .footer {{
    padding: 14px 36px;
    background: #ffffff;
    border-top: 1px solid #e2e8f0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 13px;
    color: #475569;
    font-weight: 600;
  }}
  .footer-brand {{
    color: #0f766e;
    font-weight: 800;
  }}
</style>
</head>
<body>
  <div class="canvas">
    <div class="header">
      <div>
        <div class="kicker">{esc(spec['chart_kicker'])}</div>
        <div class="h-title">{esc(spec['chart_title'])}</div>
      </div>
      <div class="h-badge">{esc(spec['code'])} · 2026</div>
    </div>
    <div class="content">
      {body_html}
    </div>
    <div class="footer">
      <span>{esc(spec['chart_footer'])}</span>
      <span class="footer-brand">nichot.com  |  2026 Verified Data</span>
    </div>
  </div>
</body>
</html>"""


SPECS = [
    # 1. Canada Express Entry FR
    {
        "artwork": "canada-express-entry.jpg",
        "cover_file": "cover-fr-canada-express-entry.webp",
        "chart_file": "chart-fr-canada-express-entry.webp",
        "category": "Budget & Canada",
        "code": "CA",
        "title": "Entrée Express Canada 2026 : Coût Réel & Preuve de Fonds",
        "subtitle": "Frais officiels IRCC 2026, épargne liquide exigée et dispense Mobilité Francophone C16.",
        "kpis": [
            {"label": "Entrée Express (Solo)", "value": "1 525 $ CA"},
            {"label": "Preuve de fonds (1 pers.)", "value": "15 263 $ CA"},
            {"label": "Mobilité Francophone C16", "value": "240 $ CA"},
        ],
        "chart_type": "bars",
        "chart_kicker": "Comparatif budgétaire IRCC 2026",
        "chart_title": "Trésorerie et frais officiels selon la voie canadienne (1 adulte)",
        "bars": [
            {"label": "Entrée Express (Fonds + Frais)", "sub": "Preuve de fonds 15 263 $ + frais IRCC + WES + TEF", "pct": 100, "metric": "~17 850 $ CA"},
            {"label": "Frais purs Entrée Express", "sub": "IRCC 1 525 $ + biométrie 85 $ + WES + TEF + médical", "pct": 22, "metric": "~2 800 $ CA"},
            {"label": "Mobilité Francophone (C16)", "sub": "Permis fermé hors Québec (avec offre d'emploi)", "pct": 8, "metric": "240 $ CA"},
            {"label": "Frais Employeur C16 vs EIMT", "sub": "Portail employeur 230 $ CA au lieu de 1 000 $ EIMT", "pct": 4, "metric": "230 $ CA"},
        ],
        "chart_footer": "Barème IRCC 2026 : économisez 3 000 à 6 000 € d'honoraires via le dépôt direct sur canada.ca.",
    },
    # 1b. Canada Express Entry EN
    {
        "artwork": "canada-express-entry.jpg",
        "cover_file": "cover-en-canada-express-entry.webp",
        "chart_file": "chart-en-canada-express-entry.webp",
        "category": "Budget & Canada",
        "code": "CA",
        "title": "Canada Express Entry Fees 2026 & Proof of Funds",
        "subtitle": "Direct IRCC government charges, settlement savings and LMIA-exempt Francophone Mobility C16.",
        "kpis": [
            {"label": "Express Entry PR (Solo)", "value": "CAD $1,525"},
            {"label": "Proof of Funds (1 Person)", "value": "CAD $15,263"},
            {"label": "Francophone Mobility C16", "value": "CAD $240"},
        ],
        "chart_type": "bars",
        "chart_kicker": "2026 IRCC Financial Breakdown",
        "chart_title": "Up-front government fees & settlement savings by Canadian pathway",
        "bars": [
            {"label": "Express Entry (Funds + Fees)", "sub": "CAD $15,263 proof of funds + IRCC + WES + IELTS/TEF", "pct": 100, "metric": "~CAD $17,850"},
            {"label": "Express Entry Direct Fees", "sub": "IRCC $1,525 + Bio $85 + WES + exam + medical", "pct": 22, "metric": "~CAD $2,800"},
            {"label": "Francophone Mobility C16", "sub": "Closed work permit outside Quebec with job offer", "pct": 8, "metric": "CAD $240"},
            {"label": "Employer Compliance vs LMIA", "sub": "Employer Portal $230 instead of $1,000 LMIA", "pct": 4, "metric": "CAD $230"},
        ],
        "chart_footer": "Apply directly on canada.ca to save $3,000 to $6,000 in unnecessary agency retainers.",
    },
    # 2. Lithuania MIGRIS FR
    {
        "artwork": "lithuania-migris.jpg",
        "cover_file": "cover-fr-lithuania-migris.webp",
        "chart_file": "chart-fr-lithuania-migris.webp",
        "category": "Europe & MIGRIS",
        "code": "LT",
        "title": "Travailler en Lituanie 2026 : Permis MIGRIS & Salaires",
        "subtitle": "Taxe d'État 220 € ou 440 €, lettre de médiation employeur et salaires nets à Vilnius.",
        "kpis": [
            {"label": "Taxe d'État MIGRIS", "value": "220 € / 440 €"},
            {"label": "Revenu Net (ex. 2 400 €)", "value": "~1 480 € / mois"},
            {"label": "Code Médiation", "value": "3 à 7 jours"},
        ],
        "chart_type": "steps",
        "chart_kicker": "Workflow officiel migracija.lt",
        "chart_title": "Les 4 étapes légales du permis de travail en Lituanie (2026)",
        "steps": [
            {"tag": "CV Europass", "title": "Postuler en anglais B1/B2", "detail": "Cibler Vilnius (IT/Fintech), Kaunas (Industrie) ou Klaipeda (Logistique)."},
            {"tag": "3 - 7 jours", "title": "Lettre de médiation MIGRIS", "detail": "L'employeur génère le code électronique Tarpininkavimo rastas."},
            {"tag": "220 € / 440 €", "title": "Dépôt en ligne & Biométrie", "detail": "Déposer sur migracija.lt avec casier apostillé (< 6 mois) chez VFS."},
            {"tag": "30 - 90 j", "title": "Carte TRP & Prise de poste", "detail": "Retrait du titre de séjour temporaire (ou Carte Bleue UE) et arrivée."},
        ],
        "chart_footer": "Vérifiez toujours votre lettre de médiation sur migracija.lt et la société sur Registru Centras.",
    },
    # 2b. Lithuania MIGRIS EN
    {
        "artwork": "lithuania-migris.jpg",
        "cover_file": "cover-en-lithuania-migris.webp",
        "chart_file": "chart-en-lithuania-migris.webp",
        "category": "Europe & MIGRIS",
        "code": "LT",
        "title": "How to Work in Lithuania 2026: MIGRIS Fees & Jobs",
        "subtitle": "State fees (€220/€440), employer mediation code, net salaries and VFS steps.",
        "kpis": [
            {"label": "State Fee (Std / Urgent)", "value": "€220 / €440"},
            {"label": "Gross to Net Pay", "value": "~€1,480 net"},
            {"label": "Mediation Code", "value": "3 - 7 days"},
        ],
        "chart_type": "steps",
        "chart_kicker": "Official migracija.lt Workflow",
        "chart_title": "4-Step Lithuania Work Permit (TRP) Process in 2026",
        "steps": [
            {"tag": "Europass CV", "title": "Apply in English B1/B2", "detail": "Target tech in Vilnius, engineering in Kaunas, or logistics in Klaipeda."},
            {"tag": "3 - 7 days", "title": "Employer Mediation Letter", "detail": "Company issues your unique Tarpininkavimo rastas code in MIGRIS."},
            {"tag": "€220 / €440", "title": "Online Filing & VFS", "detail": "Submit apostilled police check (< 6 mos) and biometrics at VFS."},
            {"tag": "30 - 90 d", "title": "TRP Card & Relocation", "detail": "Collect temporary residence permit or EU Blue Card and start work."},
        ],
        "chart_footer": "Verify every mediation code on migracija.lt and company status via Registru Centras.",
    },
    # 3. China Z Visa & Russia HQS FR
    {
        "artwork": "china-russia.jpg",
        "cover_file": "cover-fr-china-russia-visas.webp",
        "chart_file": "chart-fr-china-russia-visas.webp",
        "category": "Asie & HQS",
        "code": "CN / RU",
        "title": "Chine Visa Z & Russie HQS 2026 : Conditions & Apostille",
        "subtitle": "Notification Letter SAFEA Catégorie B, Apostille de La Haye et statut HQS sans quota.",
        "kpis": [
            {"label": "Chine Visa Z (Cat. B)", "value": "Bac+3 + 2 ans"},
            {"label": "Apostille La Haye", "value": "10 - 15 jours"},
            {"label": "Russie HQS (VKS)", "value": "Jusqu'à 3 ans"},
        ],
        "chart_type": "matrix",
        "chart_kicker": "Comparatif réglementaire 2026",
        "chart_title": "Chine Visa Z (Catégorie B) vs Russie Spécialiste HQS",
        "columns": ["Critère officiel", "Chine - Visa Z (Cat. B)", "Russie - Statut HQS", "Vigilance clé"],
        "rows": [
            ["Autorité publique", "Bureau SAFEA municipal", "Ministère Intérieur (MVD)", "Contrat signé avant dépôt"],
            ["Critère d'accès", "Licence + 2 ans exp. ou 60 pts", "Salaire plancher trimestriel", "Expérience post-diplôme"],
            ["Validité & Délai", "1 an (conv. 30 j sur place)", "3 ans (délai 14-30 j ouvrés)", "Enregistrement 24h / 7 j"],
            ["Frais indicatifs", "120 € - 220 € + apostille", "150 € - 280 € + traductions", "Assurance VHI obligatoire RU"],
        ],
        "chart_footer": "En Chine, enregistrez votre adresse au poste de police PSB dans les 24 heures.",
    },
    # 3b. China Z Visa & Russia HQS EN
    {
        "artwork": "china-russia.jpg",
        "cover_file": "cover-en-china-russia-visas.webp",
        "chart_file": "chart-en-china-russia-visas.webp",
        "category": "Asia & HQS",
        "code": "CN / RU",
        "title": "China Z Visa & Russia HQS Work Permit Guide 2026",
        "subtitle": "Category B points, Hague Apostille rules, SAFEA notification and quota-free HQS.",
        "kpis": [
            {"label": "China Category B", "value": "BA + 2 yrs"},
            {"label": "Hague Apostille", "value": "10 - 15 days"},
            {"label": "Russia HQS Permit", "value": "Up to 3 yrs"},
        ],
        "chart_type": "matrix",
        "chart_kicker": "2026 Regulatory Matrix",
        "chart_title": "China Z Visa (Category B) vs Russia Highly Qualified Specialist",
        "columns": ["Official Criterion", "China Z Visa (Cat. B)", "Russia HQS (VKS)", "Compliance Check"],
        "rows": [
            ["Issuing Authority", "Local SAFEA Bureau", "Ministry of Internal Affairs", "Signed contract required"],
            ["Core Eligibility", "Bachelor + 2 yrs or 60 pts", "Statutory quarterly salary", "Post-degree experience only"],
            ["Permit Validity", "1 yr (convert in 30 days)", "Up to 3 yrs (14-30 workdays)", "24h CN / 7d RU registration"],
            ["Estimated Fees", "€120 - €220 + apostille", "€150 - €280 + notarized trans.", "Private VHI policy mandatory"],
        ],
        "chart_footer": "Register with local police within 24h in China and migration office within 7 days in Russia.",
    },
    # 4. ATS Resume Standards FR
    {
        "artwork": "ats-resume.jpg",
        "cover_file": "cover-fr-ats-resume-standards.webp",
        "chart_file": "chart-fr-ats-resume-standards.webp",
        "category": "CV & Recrutement",
        "code": "ATS 16",
        "title": "CV Format Canadien Gratuit vs Europass & ATS 2026",
        "subtitle": "Passez Workday, Greenhouse et Lever avec les normes papier et photo exactes de 16 pays.",
        "kpis": [
            {"label": "Filtres ATS Grands Groupes", "value": "> 75 %"},
            {"label": "Format Canada & USA", "value": "Lettre US"},
            {"label": "Europe / Allemagne", "value": "A4 / CECRL"},
        ],
        "chart_type": "matrix",
        "chart_kicker": "Normes officielles 2026",
        "chart_title": "Comparatif des standards CV et filtres ATS dans 5 destinations",
        "columns": ["Destination", "Papier & Longueur", "Photo & État civil", "Critère clé ATS"],
        "rows": [
            ["Canada", "Lettre US (1 - 2 pages)", "Strictement interdits", "Intitulé CNP/NOC + KPI"],
            ["États-Unis", "Lettre US (1 page)", "Interdits (norme EEOC)", "Verbe action + outil + impact"],
            ["Lituanie / Portugal", "A4 Europass (1 - 2 p.)", "Photo sobre tolérée", "Niveaux CECRL + statut visa"],
            ["Allemagne", "A4 Lebenslauf (2 p. max)", "Photo studio appréciée", "Chronologie continue MM/AAAA"],
        ],
        "chart_footer": "Générez votre CV conforme en 1 colonne sur nichot.com/cv-studio.",
    },
    # 4b. ATS Resume Standards EN
    {
        "artwork": "ats-resume.jpg",
        "cover_file": "cover-en-ats-resume-standards.webp",
        "chart_file": "chart-en-ats-resume-standards.webp",
        "category": "Resume & Hiring",
        "code": "ATS 16",
        "title": "Canada Resume Format 2026 vs European CV Standards",
        "subtitle": "Pass Workday, Greenhouse & Lever with country-compliant size, photo and keyword rules.",
        "kpis": [
            {"label": "ATS Screening Rate", "value": "> 75 %"},
            {"label": "Canada & US Size", "value": "US Letter"},
            {"label": "EU & Germany Standard", "value": "A4 Format"},
        ],
        "chart_type": "matrix",
        "chart_kicker": "2026 Country Resume Matrix",
        "chart_title": "Formatting, photo policy and ATS triggers across 5 destinations",
        "columns": ["Target Country", "Page Size & Length", "Photo & Bio Data", "Primary ATS Trigger"],
        "rows": [
            ["Canada", "US Letter (1 - 2 pages)", "Strictly forbidden", "NOC title match + metrics"],
            ["United States", "US Letter (1 page ideal)", "Forbidden (EEOC rules)", "Action verb + tool + outcome"],
            ["Lithuania / Portugal", "A4 Europass (1 - 2 p.)", "Neutral photo allowed", "CEFR language + visa note"],
            ["Germany", "A4 Lebenslauf (2 p.)", "Pro headshot accepted", "MM/YYYY timeline + Anabin"],
        ],
        "chart_footer": "Build and score your country-specific ATS resume free at nichot.com/en/cv-studio.",
    },
    # 5. France Talent Passport FR
    {
        "artwork": "france-talent.jpg",
        "cover_file": "cover-fr-france-talent-passport.webp",
        "chart_file": "chart-fr-france-talent-passport.webp",
        "category": "Europe & France",
        "code": "FR",
        "title": "Passeport Talent France 2026 : Seuil 39 582 € & Dispense",
        "subtitle": "Titre pluriannuel 4 ans, zéro autorisation DREETS et droit au travail du conjoint.",
        "kpis": [
            {"label": "Salaire Brut Minimum", "value": "39 582 € / an"},
            {"label": "Autorisation DREETS", "value": "Dispensée"},
            {"label": "Coût Visa + Carte 4 Ans", "value": "324 € total"},
        ],
        "chart_type": "bars",
        "chart_kicker": "Comparatif seuils salariaux France 2026",
        "chart_title": "Seuils bruts annuels et coûts directs des titres de travail en France",
        "bars": [
            {"label": "Carte Bleue Européenne", "sub": "Titre 4 ans haute qualification, dispense DREETS", "pct": 100, "metric": "53 836 € / an"},
            {"label": "Talent Salarié Qualifié", "sub": "Bac+5 + contrat > 3 mois, conjoint travaille dès J1", "pct": 74, "metric": "39 582 € / an"},
            {"label": "Visa Salarié Classique", "sub": "Autorisation DREETS obligatoire + taxe employeur", "pct": 40, "metric": "SMIC / Conv."},
            {"label": "Frais Candidat (Visa + OFII)", "sub": "99 € visa France-Visas + 225 € timbre carte 4 ans", "pct": 10, "metric": "324 € total"},
        ],
        "chart_footer": "Le conjoint obtient une carte Talent Famille de 4 ans avec plein droit au travail.",
    },
    # 5b. France Talent Passport EN
    {
        "artwork": "france-talent.jpg",
        "cover_file": "cover-en-france-talent-passport.webp",
        "chart_file": "chart-en-france-talent-passport.webp",
        "category": "Europe & France",
        "code": "FR",
        "title": "France Talent Passport 2026: €39,582 Threshold & Steps",
        "subtitle": "4-year multi-year card, DREETS work permit exemption and full spouse work rights.",
        "kpis": [
            {"label": "Minimum Gross Salary", "value": "€39,582 / yr"},
            {"label": "DREETS Work Permit", "value": "Exempt"},
            {"label": "Total State Fees", "value": "€324"},
        ],
        "chart_type": "bars",
        "chart_kicker": "2026 French Work Permit Thresholds",
        "chart_title": "Gross annual salary requirements across French skilled tracks",
        "bars": [
            {"label": "EU Blue Card (France)", "sub": "4-year permit, DREETS-exempt, EU mobility", "pct": 100, "metric": "€53,836 / yr"},
            {"label": "Talent Qualified Employee", "sub": "Master's + >3-month contract, spouse works Day 1", "pct": 74, "metric": "€39,582 / yr"},
            {"label": "Standard Salarie Visa", "sub": "Requires DREETS prior permit & employer tax", "pct": 40, "metric": "SMIC / CBA"},
            {"label": "Candidate Fees (Visa+OFII)", "sub": "€99 France-Visas + €225 ANEF 4-year card stamp", "pct": 10, "metric": "€324 total"},
        ],
        "chart_footer": "Spouses receive a 4-year Talent Family card authorizing any employment in France.",
    },
    # 6. Verify Foreign Job Offer FR
    {
        "artwork": "verify-scam.jpg",
        "cover_file": "cover-fr-verify-job-offer.webp",
        "chart_file": "chart-fr-verify-job-offer.webp",
        "category": "Sécurité & Contrats",
        "code": "SAFE",
        "title": "Vérifier un Contrat Canada & Étranger 2026 : Anti-Arnaque",
        "subtitle": "5 contrôles publics gratuits : NEQ, Corporations Canada, SIREN, GOV.UK et MIGRIS.",
        "kpis": [
            {"label": "Frais EIMT Employeur", "value": "0 € candidat"},
            {"label": "Visa Salarié Émirats", "value": "0 € candidat"},
            {"label": "Contrôle Registre", "value": "< 3 minutes"},
        ],
        "chart_type": "steps",
        "chart_kicker": "Protocole Anti-Fraude en 4 contrôles",
        "chart_title": "Authentifier une offre d'emploi internationale avant tout paiement",
        "steps": [
            {"tag": "Domaine Pro", "title": "1. Vérifier l'e-mail", "detail": "Refuser Gmail, Yahoo ou WhatsApp. Contrôler l'ancienneté WHOIS du domaine."},
            {"tag": "Registre État", "title": "2. Contrôler la société", "detail": "Rechercher sur Corporations Canada, NEQ, SIREN ou GOV.UK Sponsors."},
            {"tag": "Code Portail", "title": "3. Exiger le n° officiel", "detail": "Numéro d'offre Axxxxxxx (CA), CoS (UK) ou code médiation MIGRIS (LT)."},
            {"tag": ".gc.ca / .gouv", "title": "4. Payer uniquement l'État", "detail": "Régler uniquement sur domaine d'État ou au guichet VFS / TLScontact."},
        ],
        "chart_footer": "Comparez toujours toute somme réclamée aux barèmes officiels sur nichot.com/simulateur.",
    },
    # 6b. Verify Foreign Job Offer EN
    {
        "artwork": "verify-scam.jpg",
        "cover_file": "cover-en-verify-job-offer.webp",
        "chart_file": "chart-en-verify-job-offer.webp",
        "category": "Safety & Compliance",
        "code": "SAFE",
        "title": "How to Check If an Overseas Job Offer Is Legit (2026)",
        "subtitle": "Free 4-step verification across Canada LMIA, GOV.UK Sponsors, MIGRIS & UAE MOHRE.",
        "kpis": [
            {"label": "Canada LMIA Fee", "value": "$0 to worker"},
            {"label": "UAE Employment Visa", "value": "$0 to worker"},
            {"label": "Registry Audit", "value": "< 3 minutes"},
        ],
        "chart_type": "steps",
        "chart_kicker": "4-Step Anti-Scam Audit",
        "chart_title": "Verify any foreign job contract before sending documents or money",
        "steps": [
            {"tag": "Domain Check", "title": "1. Inspect Sender Domain", "detail": "Reject Gmail/WhatsApp offers. Check WHOIS domain age vs real company site."},
            {"tag": "Gov Registry", "title": "2. Audit Legal Entity", "detail": "Search Corporations Canada, Companies House, GOV.UK Sponsors or SIREN."},
            {"tag": "Portal ID", "title": "3. Require Gov Reference", "detail": "Request Portal Offer Axxxxxxx (CA), CoS (UK) or MIGRIS code (LT)."},
            {"tag": ".gov / VFS", "title": "4. Pay Official Portals Only", "detail": "Never wire money to individuals. Pay only on .gov/.gc.ca or VFS/TLS."},
        ],
        "chart_footer": "Cross-check official 2026 visa fees anytime at nichot.com/en/cost-calculator.",
    },
    # 7. Germany Chancenkarte FR
    {
        "artwork": "germany-chancenkarte.jpg",
        "cover_file": "cover-fr-germany-chancenkarte.webp",
        "chart_file": "chart-fr-germany-chancenkarte.webp",
        "category": "Europe & Allemagne",
        "code": "DE",
        "title": "Chancenkarte Allemagne 2026 : Points & Compte Bloqué",
        "subtitle": "13 092 € sur Sperrkonto, 6 points minimum, Anabin/ZAB et travail 20 h/semaine.",
        "kpis": [
            {"label": "Compte Bloqué (12 mois)", "value": "13 092 €"},
            {"label": "Droit au Travail", "value": "20 h / sem."},
            {"label": "Seuil Voie à Points", "value": "6 points min."},
        ],
        "chart_type": "bars",
        "chart_kicker": "Système officiel Section 20a (Make it in Germany)",
        "chart_title": "Comment cumuler les 6 points requis pour la Chancenkarte 2026",
        "bars": [
            {"label": "Reconnaissance partielle ZAB", "sub": "Diplôme >= 2 ans reconnu localement + avis ZAB", "pct": 100, "metric": "4 points"},
            {"label": "5+ ans d'expérience / Allemand B2", "sub": "Expérience récente (sur 7 ans) ou niveau B2 Goethe", "pct": 75, "metric": "3 points"},
            {"label": "Âge <= 35 ans / Allemand B1", "sub": "Ou 2 ans d'expérience qualifiée sur les 5 ans", "pct": 50, "metric": "2 points"},
            {"label": "Anglais C1 / Métier en tension", "sub": "IT, Ingénierie, Santé, BTP ou séjour antérieur DE", "pct": 25, "metric": "1 point"},
        ],
        "chart_footer": "Prérequis obligatoires : diplôme >= 2 ans + Anglais B2 ou Allemand A1 certifié.",
    },
    # 7b. Germany Chancenkarte EN
    {
        "artwork": "germany-chancenkarte.jpg",
        "cover_file": "cover-en-germany-chancenkarte.webp",
        "chart_file": "chart-en-germany-chancenkarte.webp",
        "category": "Europe & Germany",
        "code": "DE",
        "title": "Germany Opportunity Card 2026: €1,091/mo & Points",
        "subtitle": "1-year job search visa, €13,092 Sperrkonto, Anabin/ZAB and 20h/week work right.",
        "kpis": [
            {"label": "Blocked Account (1 yr)", "value": "€13,092"},
            {"label": "Part-Time Work Right", "value": "20 hrs / wk"},
            {"label": "Points Pathway", "value": "6 pts min."},
        ],
        "chart_type": "bars",
        "chart_kicker": "Section 20a Points Breakdown",
        "chart_title": "How to reach 6 points on Germany's Opportunity Card scale (2026)",
        "bars": [
            {"label": "Partial Recognition (ZAB)", "sub": "Foreign degree >= 2 yrs with partial ZAB notice", "pct": 100, "metric": "4 points"},
            {"label": "5+ yrs Exp. or German B2", "sub": "Qualifying work in last 7 yrs or Goethe B2 level", "pct": 75, "metric": "3 points"},
            {"label": "Age <= 35 or German B1", "sub": "Or 2+ yrs skilled experience in the last 5 yrs", "pct": 50, "metric": "2 points"},
            {"label": "English C1 / Shortage Job", "sub": "STEM, Healthcare, Trades or prior 6-mo stay in DE", "pct": 25, "metric": "1 point"},
        ],
        "chart_footer": "Baseline gate: 2+ year recognized qualification + certified English B2 or German A1.",
    },
    # 8. UK, Australia, Portugal FR
    {
        "artwork": "uk-au-pt.jpg",
        "cover_file": "cover-fr-uk-australia-portugal.webp",
        "chart_file": "chart-fr-uk-australia-portugal.webp",
        "category": "Comparatif Visas 2026",
        "code": "PT / UK / AU",
        "title": "Portugal, Royaume-Uni et Australie 2026 : Comparatif Visas",
        "subtitle": "Recherche emploi 120 j (2 610 €), Skilled Worker / Health & Care et Visa 482.",
        "kpis": [
            {"label": "Portugal (Recherche 120 j)", "value": "90 € + 2 610 €"},
            {"label": "UK Health & Care Visa", "value": "~3 semaines"},
            {"label": "Australie Visa 482", "value": "3 115 $ AU"},
        ],
        "chart_type": "matrix",
        "chart_kicker": "Comparatif multi-corridors 2026",
        "chart_title": "Portugal vs Royaume-Uni vs Australie : coûts, anglais et résidence",
        "columns": ["Critère 2026", "Portugal (120 j / D3)", "Royaume-Uni (Skilled)", "Australie (Visa 482)"],
        "rows": [
            ["Offre d'emploi", "Non (120 j) / Oui (D3)", "Oui (CoS sponsor agréé)", "Oui (employeur sponsor)"],
            ["Frais officiels", "90 € (+ ~2 610 € fonds)", "719-1500 £ (+ IHS hors santé)", "3 115 $ AU (~1 920 €)"],
            ["Test d'anglais", "Aucun test IELTS exigé", "IELTS for UKVI (B1 min.)", "IELTS 5.0+ ou PTE Acad."],
            ["Résidence perm.", "Oui via titres AIMA", "Oui (ILR après 5 ans)", "Oui après 2 ans (186)"],
        ],
        "chart_footer": "Vérifiez chaque sponsor UK sur GOV.UK et prévoyez l'assurance OVHC en Australie.",
    },
    # 8b. UK, Australia, Portugal EN
    {
        "artwork": "uk-au-pt.jpg",
        "cover_file": "cover-en-uk-australia-portugal.webp",
        "chart_file": "chart-en-uk-australia-portugal.webp",
        "category": "2026 Visa Comparison",
        "code": "PT / UK / AU",
        "title": "Easiest Work Visas 2026: Portugal, UK & Australia",
        "subtitle": "120-day Job Seeker Visa, UK Health & Care exemption and Australia 482 pathway.",
        "kpis": [
            {"label": "Portugal Job Seeker", "value": "€90 + €2,610"},
            {"label": "UK Health & Care", "value": "~3 weeks"},
            {"label": "Australia Visa 482", "value": "AUD $3,115"},
        ],
        "chart_type": "matrix",
        "chart_kicker": "2026 Multi-Country Comparison",
        "chart_title": "Portugal vs United Kingdom vs Australia: Fees, Tests & PR Path",
        "columns": ["2026 Metric", "Portugal (120d / D3)", "UK (Skilled / Care)", "Australia (Visa 482)"],
        "rows": [
            ["Prior Job Offer", "No (120d) / Yes (D3)", "Yes (Licensed CoS)", "Yes (Approved sponsor)"],
            ["Gov Visa Fee", "€90 (+ €2,610 savings)", "£719-£1,500 (+ IHS)", "AUD $3,115 (~€1,920)"],
            ["English Test", "Not mandatory", "IELTS UKVI (B1 min.)", "IELTS 5.0+ or PTE Acad."],
            ["Permanent Res.", "Yes via AIMA renewals", "ILR after 5 years", "Subclass 186 after 2 yrs"],
        ],
        "chart_footer": "Always check the live GOV.UK Sponsor Register before accepting a UK job offer.",
    },
    # 9. Day 1: Quebec Arrima PSTQ FR
    {
        "artwork": "quebec-arrima.jpg",
        "cover_file": "cover-fr-canada-arrima-quebec.webp",
        "chart_file": "chart-fr-canada-arrima-quebec.webp",
        "category": "Budget & Québec",
        "code": "CA-QC",
        "title": "Arrima Québec (PSTQ) 2026 : Coût CSQ, Points & Délais",
        "subtitle": "Frais MIFI 940 $ CA, autonomie financière 3 957 $ CA, 4 volets PSTQ et étape fédérale IRCC.",
        "kpis": [
            {"label": "Frais CSQ MIFI (Solo)", "value": "940 $ CA"},
            {"label": "Autonomie Financière", "value": "3 957 $ CA"},
            {"label": "Étape Fédérale IRCC", "value": "1 590 $ CA"},
        ],
        "chart_type": "steps",
        "chart_kicker": "Parcours officiel Arrima & PSTQ 2026",
        "chart_title": "Les 4 étapes du Certificat de sélection du Québec (CSQ) à la RP",
        "steps": [
            {"tag": "Oral 7 / Écrit 5", "title": "1. Test français officiel", "detail": "Passer TEF Canada, TCF Québec ou DALF selon l'Échelle québécoise."},
            {"tag": "0 $ CA (90 j)", "title": "2. Déclaration Arrima", "detail": "Créer le profil PSTQ gratuit (Volets 1 à 4) et attendre l'invitation."},
            {"tag": "940 $ CA + 60 j", "title": "3. Demande CSQ MIFI", "detail": "Payer 940 $ CA, signer le contrat d'autonomie (3 957 $ CA) et test valeurs."},
            {"tag": "1 590 $ CA (11 m)", "title": "4. RP Fédérale IRCC", "detail": "Déposer la résidence permanente sur canada.ca avec le CSQ et la biométrie."},
        ],
        "chart_footer": "Attention : le dépôt initial sur Arrima est gratuit. Refusez tout paiement avant invitation.",
    },
    # 9b. Day 1: Quebec Arrima PSTQ EN
    {
        "artwork": "quebec-arrima.jpg",
        "cover_file": "cover-en-canada-arrima-quebec.webp",
        "chart_file": "chart-en-canada-arrima-quebec.webp",
        "category": "Budget & Quebec",
        "code": "CA-QC",
        "title": "Quebec Arrima PSTQ 2026: CSQ Fees, French & Timeline",
        "subtitle": "2026 MIFI fee (CAD $940), CAD $3,957 autonomy contract, 4 streams and IRCC stage.",
        "kpis": [
            {"label": "MIFI CSQ Fee (Main)", "value": "CAD $940"},
            {"label": "Financial Autonomy", "value": "CAD $3,957"},
            {"label": "IRCC Federal PR Stage", "value": "CAD $1,590"},
        ],
        "chart_type": "steps",
        "chart_kicker": "Official Arrima PSTQ Roadmap 2026",
        "chart_title": "4 Steps from Quebec Expression of Interest to Canadian PR",
        "steps": [
            {"tag": "Oral 7 / Writ 5", "title": "1. Certified French Test", "detail": "Take TEF Canada or TCF Quebec to meet Stream 1-4 language gates."},
            {"tag": "CAD $0 (Free)", "title": "2. Arrima Profile (PSTQ)", "detail": "Submit your free Expression of Interest across Streams 1 to 4."},
            {"tag": "CAD $940 (60 d)", "title": "3. MIFI CSQ Application", "detail": "Accept invite in 30d, pay $940, sign $3,957 contract & values test."},
            {"tag": "CAD $1,590 (11 m)", "title": "4. Federal IRCC PR Filing", "detail": "Submit final PR file + biometrics on canada.ca using your CSQ."},
        ],
        "chart_footer": "Creating an Arrima Expression of Interest costs CAD $0. Fees apply only after invitation.",
    },
    # 10. Day 2: Fully Funded Scholarships 2026-2027 FR
    {
        "artwork": "scholarships-2027.jpg",
        "cover_file": "cover-fr-scholarships-2027.webp",
        "chart_file": "chart-fr-scholarships-2027.webp",
        "category": "Bourses 2026-2027",
        "code": "TOP 10",
        "title": "Bourses Entièrement Financées 2026-2027 : Top 10 Vérifié",
        "subtitle": "Allocations mensuelles officielles, prise en charge scolarité et calendriers (Erasmus, Eiffel, DAAD, CSC, Chevening).",
        "kpis": [
            {"label": "Erasmus Mundus (UE)", "value": "1 400 € / mois"},
            {"label": "France Eiffel (Master/PhD)", "value": "1 200 - 2 000 €"},
            {"label": "DAAD EPOS & Chevening", "value": "992 € / 1 516 £"},
        ],
        "chart_type": "bars",
        "chart_kicker": "Barème officiel des allocations mensuelles 2026-2027",
        "chart_title": "Comparatif des bourses de vie mensuelles (hors scolarité et avion)",
        "bars": [
            {"label": "Suisse ESKAS (PhD / Rech.)", "sub": "1 920 CHF/mois + assurance maladie + vol retour", "pct": 100, "metric": "~2 050 € / mois"},
            {"label": "UK Chevening & Commonwealth", "sub": "100 % scolarité + 1 215 à 1 690 £/mois + avion", "pct": 86, "metric": "~1 750 € / mois"},
            {"label": "Erasmus Mundus (Master UE)", "sub": "1 400 €/mois (24 mois max) + 0 € frais scolarité", "pct": 68, "metric": "1 400 € / mois"},
            {"label": "France Eiffel & DAAD EPOS", "sub": "Eiffel 1 200 €/m (2 000 € PhD) · DAAD 992 €/m (+ vol)", "pct": 58, "metric": "992 - 1 200 €"},
        ],
        "chart_footer": "Complétez avec Suède SI (12 000 SEK), Japon MEXT (144 000 JPY), Corée GKS et Chine CSC.",
    },
    # 10b. Day 2: Fully Funded Scholarships 2026-2027 EN
    {
        "artwork": "scholarships-2027.jpg",
        "cover_file": "cover-en-scholarships-2027.webp",
        "chart_file": "chart-en-scholarships-2027.webp",
        "category": "Scholarships 2027",
        "code": "TOP 10",
        "title": "10 Fully Funded Scholarships 2026-2027: Official Stipends",
        "subtitle": "Verified monthly living allowances, full tuition waivers and deadlines across Europe, UK and Asia.",
        "kpis": [
            {"label": "Erasmus Mundus (EU)", "value": "€1,400 / mo"},
            {"label": "France Eiffel (Master/PhD)", "value": "€1,200 - €2,000"},
            {"label": "DAAD EPOS & Chevening", "value": "€992 / £1,516"},
        ],
        "chart_type": "bars",
        "chart_kicker": "2026-2027 Official Monthly Stipend Index",
        "chart_title": "Monthly living allowances compared (plus full tuition & airfare)",
        "bars": [
            {"label": "Swiss ESKAS (PhD / Research)", "sub": "CHF 1,920/mo + Swiss health cover + return flight", "pct": 100, "metric": "~€2,050 / mo"},
            {"label": "UK Chevening & Commonwealth", "sub": "100% tuition + £1,215 to £1,690/mo + airfare", "pct": 86, "metric": "~€1,750 / mo"},
            {"label": "Erasmus Mundus Joint Master", "sub": "€1,400/mo up to 24 mos + 100% tuition waiver", "pct": 68, "metric": "€1,400 / mo"},
            {"label": "France Eiffel & DAAD EPOS", "sub": "Eiffel €1,200/mo (€2,000 PhD) · DAAD €992/mo (+ flight)", "pct": 58, "metric": "€992 - €1,200"},
        ],
        "chart_footer": "Also featured: Sweden SI (SEK 12,000), Japan MEXT (¥144,000), Korea GKS & China CSC.",
    },
]


def save_webp(png_bytes: bytes, out_path: Path, quality: int = 84) -> None:
    with Image.open(io.BytesIO(png_bytes)) as img:
        img.convert("RGB").save(out_path, format="WEBP", quality=quality, method=6)


def main() -> None:
    generated = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)

        for spec in SPECS:
            # 1. Cover 1200x630
            page.set_viewport_size({"width": 1200, "height": 630})
            page.set_content(build_cover_html(spec), wait_until="load")
            cover_png = page.screenshot(type="png")
            cover_path = OUT_DIR / spec["cover_file"]
            save_webp(cover_png, cover_path, quality=83)
            generated.append(cover_path)

            # 2. Inline Chart / Diagram 1200x540
            page.set_viewport_size({"width": 1200, "height": 540})
            page.set_content(build_chart_html(spec), wait_until="load")
            chart_png = page.screenshot(type="png")
            chart_path = OUT_DIR / spec["chart_file"]
            save_webp(chart_png, chart_path, quality=85)
            generated.append(chart_path)

        browser.close()

    total_kb = sum(f.stat().st_size for f in generated) / 1024.0
    max_kb = max(f.stat().st_size for f in generated) / 1024.0
    print(f"Generated {len(generated)} modern WebP visuals in {OUT_DIR}")
    print(f"Total size: {total_kb:.1f} KB | Max file size: {max_kb:.1f} KB")


if __name__ == "__main__":
    main()
