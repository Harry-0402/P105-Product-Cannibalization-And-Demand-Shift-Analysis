# P105 — Business Insights Report
## Product Cannibalization & Demand Shift Analysis

**Prepared by:** Harish Chavan  
**Date:** July 2026  
**Dataset:** 60,000 transaction records (Jan 2023 – Dec 2024)

---

## The Business Problem & Dashboard Purpose

When VedaFresh launched 5 new products in June 2024, monthly revenue climbed from **₹66.3L to ₹75.6L**—making the launch look like an easy win. In reality, many loyal customers simply stopped buying older, higher-priced items like **Classic Cold Brew Bottle (P6)** (down **38.6%**) and switched to cheaper new drinks (**Probiotic Mango Lassi** and **Chilled Café Milkshake**). Without a way to separate **brand-new growth** from **customers just switching between our own products**, the company risks celebrating fake growth while hurting per-order value (**-9.83%**) and mismanaging stock.

**Why This Dashboard Exists:** Think of the dashboard as a post-launch truth detector—showing which existing products lost buyers to new launches, how much revenue was genuinely gained versus shifted, and what pricing, retention, and stock actions protect total profit.

---

## Executive Summary

This analysis examines the impact of launching five new products (**P1–P5**) on **June 1, 2024** across VedaFresh Consumer Goods' 25-product portfolio. While total monthly revenue rose after the launch (`₹66.3L` → `₹75.6L/month`), **Classic Cold Brew Bottle (P6)** experienced significant cannibalization from the new **RTD Chilled Drinks** launches (**Probiotic Mango Lassi · P4** and **Chilled Café Milkshake · P5**), and average revenue per transaction contracted by **-9.83%** due to lower launch price points (`~₹48` vs. `₹60.13` for P6 and `₹131.92` portfolio average).

| Metric | Value |
|--------|-------|
| Launch Date | June 1, 2024 |
| Launched Products | P1 (Laundry Care), P2 (Cultured Dairy & Curd), P3 (Bath & Skin Cleansers), P4 & P5 (RTD Chilled Drinks) |
| Primary Cannibalized Product | P6 — Classic Cold Brew Bottle (Beverages, RTD Chilled Drinks) |
| P6 Sales Decline | -38.64% avg units/transaction after launch (7,533 units lost vs. pre-launch pace) |
| Cannibalization Rate | 18.3% |
| Customer Switching Rate | 14.9% (230 of 1,546 pre-launch P6 customers) |

---

## Key Findings

### 1. Cannibalization Confirmed
- **Classic Cold Brew Bottle (P6)** dropped **-38.64%** in average sales (`28.70` → `17.61` units/record) after **Probiotic Mango Lassi (P4)** and **Chilled Café Milkshake (P5)** launched in the same **RTD Chilled Drinks** group
- The **18.3% cannibalization rate** means roughly 18% of P4+P5 post-launch sales volume (`41,198` units) came directly at P6's expense (`7,533` units lost vs. its pre-launch monthly pace)
- Unaffected product groups (**Daily Dairy Staples**, **Hot & Refreshing Beverages**, **Hair Care**, **Home & Surface Care**, **Savory & Roasted Snacks**) showed near-zero change (`-1.24%` to `+1.77%`)

### 2. Customer Migration
- **14.9%** (`230` of `1,546`) of Classic Cold Brew Bottle (P6)'s pre-launch customer base switched to P4/P5 after launch
- `114` P6 buyers stayed loyal to P6, while `1,202` pre-launch buyers did not repurchase P6 in the post-launch window
- Overall portfolio customer retention across the pre/post period remained **85.7%**

### 3. Products with Sales Decline
- **P6 — Classic Cold Brew Bottle** (Beverages, RTD Chilled Drinks): **-38.64%** — Cannibalized by P4/P5
- **P7 — Neem & Tulsi Face Wash** (Personal Care, Bath & Skin Cleansers): **-37.94%** — Contraction alongside P3 launch in the same group
- **P8 — Daily Shea Body Wash** (Personal Care, Bath & Skin Cleansers): **-38.43%** — Contraction alongside P3 launch in the same group
- **P9 — Aloe Exfoliating Scrub** (Personal Care, Bath & Skin Cleansers): **-38.44%** — Contraction alongside P3 launch in the same group
- **P10 — Classic Plain Curd Cup** (Dairy, Cultured Dairy & Curd): **-38.02%** — Contraction alongside P2 launch in the same group

### 4. Unaffected Products
- **P11–P25** across unaffected product groups (plus **Laundry Care**, where **P1 Bio-Enzyme Laundry Pods** launched without hurting P11 or P15) maintained stable sales patterns
- Regional performance remained balanced across **North, South, East, and West**

### 5. Marketing & Pricing
- Overall **Marketing ROI is 1.29x** (`₹165.6M` revenue across marketing spend), varying substantially by product
- Portfolio average selling price is **₹131.92**; because new launches (especially P2, P4, P5 at `₹47–₹48`) are priced well below legacy Home/Personal Care items, average revenue per transaction dropped **-9.83%** (`-7.32%` avg units/record) even as total monthly revenue increased (`₹66.3L` → `₹75.6L`)
- Luxury price band (`>₹200`) drives the highest total revenue despite lower unit volume

### 6. Inventory Impact
- **10.0%** of records (`5,145` records) show out-of-stock situations (**90.0%** stock availability)
- Stockouts compound lost sales and unintended cross-product switching across the portfolio

---

## KPI Scorecard

| KPI | Value |
|-----|-------|
| Total Sales | 1,370,037 units |
| Total Revenue | ₹165,594,778 (~₹165.6M) |
| Pre- vs. Post-Launch Monthly Revenue | ₹66.3L/mo → ₹75.6L/mo |
| Per-Transaction Revenue Change | -9.83% (-7.32% units/transaction) |
| Average Selling Price | ₹131.92 |
| Average Rating | 4.00 / 5 |
| Marketing ROI | 1.29x |
| Stock Availability | 90.0% (5,145 OOS records) |
| Products / Active Customers | 25 products / 8,973 customers |
| Regions | 4 (North, South, East, West) |

---

## Recommendations

### High Priority
1. **Product Strategy** — Monitor P6 closely. Consider differentiating or phasing out if decline continues
2. **Customer Retention** — Implement loyalty programs for P6 customers to reduce switching
3. **Growth Assessment** — Measure NET new revenue (total growth minus cannibalized revenue)

### Medium Priority
4. **Pricing Strategy** — Reposition P6 pricing to compete with P4/P5
5. **Marketing Focus** — Promote P4/P5 to new customer segments rather than existing P6 customers
6. **Launch Strategy** — For future launches, assess cannibalization risk BEFORE launch

### Low Priority
7. **Inventory Planning** — Maintain strong stock availability to avoid compounding cannibalization
8. **Regional Strategy** — Performance is balanced; no region-specific interventions needed

---

## Deliverables

| Deliverable | Location |
|------------|----------|
| Clean Dataset | `Data/cannibalization_cleaned.csv` |
| Final Dataset | `Data/cannibalization_cleaned.csv` |
| Phase 1 Notebook | `Notebooks/Phase1_Data_Understanding.ipynb` |
| Phase 2 Notebook | `Notebooks/Phase2_Cleaning_Feature_Engineering.ipynb` |
| Phase 3 Notebook | `Notebooks/Phase3_EDA_Visualization.ipynb` |
| Phase 4 Notebook | `Notebooks/Phase4_Product_Performance.ipynb` |
| Phase 5 Notebook | `Notebooks/Phase5_Cannibalization_Analysis.ipynb` |
| Phase 6 Notebook | `Notebooks/Phase6_Customer_Pricing_Marketing_Inventory.ipynb` |
| Phase 7 Notebook | `Notebooks/Phase7_KPI_Recommendations.ipynb` |
| Interactive Dashboard | `Dashboard/index.html` |
| Business Report | `Reports/business_insights_report.md` |

---

*End of Report*
