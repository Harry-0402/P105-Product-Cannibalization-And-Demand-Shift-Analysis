# P105: Product Cannibalization & Demand Shift Analysis 📊

*A comprehensive, end-to-end Business Analytics portfolio project demonstrating full-stack data science, commercial awareness, and interactive frontend visualization.*

![Dashboard Preview](Images/executive.png)

---

## 📌 The Business Problem & Dashboard Purpose
When **VedaFresh Consumer Goods** launched 5 new products in June 2024, monthly revenue climbed from **₹66.3L to ₹75.6L**—making the launch look like an easy win. In reality, many loyal customers simply stopped buying older, higher-priced items like **Classic Cold Brew Bottle (P6)** (down **38.6%**) and switched to cheaper new drinks (**Probiotic Mango Lassi** and **Chilled Café Milkshake**). Without separating **brand-new growth** from **customers just switching between our own products**, the company risks celebrating fake growth while hurting per-order value (**-9.83%**) and mismanaging stock.

**Why This Dashboard Exists:** Think of this dashboard as a post-launch truth detector—showing which existing products lost buyers to new launches, how much revenue was genuinely gained versus shifted, and what actions (pricing, bundles, retention, and stock control) protect total profit.

---

## 🚀 Project Highlights & Key Skills Showcased
- **Full-Stack Analytics**: Bridged the gap between backend Python data processing and frontend executive storytelling.
- **Statistical Measurement**: Calculated exact Cannibalization Rates, Demand Shifts, and Customer Switcher percentages using pre/post-launch cohort analysis.
- **Data Engineering**: Processed 60,000+ transactional records across 2 years into an optimized JSON payload for instant frontend rendering.
- **Interactive UI/UX Design**: Built a custom, responsive HTML/JS/CSS dashboard featuring Dark/Light mode, interactive Chart.js visualizations, and dynamic cross-filtering slicers (without relying on drag-and-drop tools like Tableau).
- **Commercial Acumen**: Translated raw data into strategic business recommendations (targeted bundling, regional marketing).

---

## 🛠️ Methodology: The 7-Phase Analytical Pipeline

The core analysis was conducted in Python via Jupyter Notebooks, structured into 7 distinct phases:

1. **Data Collection & Cleaning**: Handled missing values, standardized categorical strings, and calculated baseline `Sales` and `Revenue` metrics.
2. **Exploratory Data Analysis (EDA)**: Analyzed seasonality, regional performance, and top-selling product categories prior to the launch event.
3. **Feature Engineering**: Segmented the timeline into `Before_Launch` and `After_Launch` periods and grouped products logically.
4. **Product Performance**: Ranked products by total revenue and growth percentage to identify baseline anomalies.
5. **Cannibalization Analysis (Core)**: 
   - Identified the specific cannibalization of **Classic Cold Brew Bottle (P6)** by the newly launched **Probiotic Mango Lassi (P4)** and **Chilled Café Milkshake (P5)**.
   - Proved that **14.9%** of P6's historical customers actively migrated to the new RTD chilled drinks.
6. **Customer, Pricing & Inventory Analysis**: Analyzed how lower launch price points (~₹48 vs. ₹60.13 for P6 and ₹131.92 portfolio average) pulled per-transaction revenue down **-9.83%**, alongside a **1.29x** marketing ROI and **90.0%** stock availability.
7. **KPIs & Business Recommendations**: Formulated strategic interventions to recover high-margin sales.

---

## 📈 Key Findings & Business Impact

The analysis uncovered a hidden demand shift beneath rising headline revenue (`₹66.3L` → `₹75.6L/month`):
* **Cannibalization Rate**: **18.3%** of the new RTD chilled drinks' (`P4 + P5`) sales volume was cannibalized directly from the existing **Classic Cold Brew Bottle (P6)**, whose average sales fell **-38.64%**.
* **Customer Migration**: **14.9%** of P6's loyal customer base switched over to purchase the cheaper new RTD drinks (`₹48` vs. `₹60`).
* **Per-Order Revenue Contraction**: Because the new launches were priced lower, average revenue per transaction contracted by **-9.83%** (and average units per transaction by **-7.32%**), even though overall monthly revenue increased.
* **Action Taken**: Recommended closing the `₹60` vs. `₹48` price gap with targeted `₹49–₹52` bundles, launching retention win-back offers for P6 buyers, and maintaining >95% stock availability on staple lines.

---

---

## 🖼️ Dashboard Gallery (All 11 Views)

### 1. Executive Overview
![Executive Overview](Images/executive.png)

### 2. Sales Performance
![Sales Performance](Images/sales.png)

### 3. Product Performance
![Product Performance](Images/products.png)

### 4. Cannibalization Analysis
![Cannibalization Analysis](Images/cannibalization.png)

### 5. Customer Insights
![Customer Insights](Images/customers.png)

### 6. Pricing Analysis
![Pricing Analysis](Images/pricing.png)

### 7. Marketing Analysis
![Marketing Analysis](Images/marketing.png)

### 8. Inventory Analysis
![Inventory Analysis](Images/inventory.png)

### 9. Regional Analysis
![Regional Analysis](Images/regional.png)

### 10. Strategic Recommendations
![Strategic Recommendations](Images/recommendations.png)

### 11. Creator Profile
![Creator Profile](Images/creator.png)

---

## 💻 Technical Architecture

### Tech Stack
- **Data Processing**: Python, Pandas, NumPy
- **Analysis & Visualization**: Jupyter Notebooks, Matplotlib, Seaborn
- **Frontend Dashboard**: HTML5, Vanilla CSS (Glassmorphism UI), JavaScript, Chart.js (v4.4)
- **Documentation**: Markdown, docx templates

### Repository Structure
```text
📦 P105-Product-Cannibalization
 ┣ 📂 Dashboard/         # Static HTML/CSS/JS frontend dashboard
 ┣ 📂 Data/              # Raw and cleaned CSV transaction datasets (60k+ rows)
 ┣ 📂 Notebooks/         # 7-Phase analytical Jupyter Notebooks (.ipynb)
 ┣ 📂 Reports/           # Executive Slide Deck (.pptx) and Markdown reports
 ┣ 📂 Src/               # Python processing scripts for automated data pipelines
 ┣ 📜 README.md          # Project documentation
 ┗ 📜 requirements.txt   # Python dependencies for the backend
```

---

## ⚙️ How to Run the Project Locally

### 1. Setup the Python Environment
Ensure you have Python 3.9+ installed. Install the required data science libraries:
```bash
pip install -r requirements.txt
```

### 2. Run the Analysis (Backend)
Navigate to the `Notebooks/` directory. Run the notebooks sequentially (Phase 1 through Phase 7) to process the raw transactional data, calculate the cannibalization metrics, and output the final charts.

### 3. Generate Dashboard Data (Pipeline)
Run the Python data pipeline script to aggregate the processed data into a lightweight `data.js` file for the dashboard:
```bash
python Src/generate_dashboard_data.py
```

### 4. View the Interactive Dashboard (Frontend)
Because the dashboard is fully static and client-side, no local server is required. Simply double-click `Dashboard/index.html` to open it in your web browser and interact with the data!

---

## 🌍 Live Deployment
You can view the live, fully interactive dashboard directly in your browser without downloading any code!

🔗 **[View Live Dashboard Here](https://Harry-0402.github.io/P105-Product-Cannibalization-/Dashboard/index.html)** *(Make sure GitHub Pages is enabled in the repository settings to activate this link)*.

---
*Created as a self-directed portfolio project to demonstrate advanced capabilities in Business Analytics, Data Engineering, and UI/UX Design.*
