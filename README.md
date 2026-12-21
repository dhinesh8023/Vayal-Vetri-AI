# 🌾 VayalVetri AI

### Grow Smart. Sell Smart. Earn Better.

**VayalVetri AI** is a Smart Agricultural Market Intelligence and Net Profit Optimization Platform designed to help farmers make informed selling decisions using market intelligence, price forecasting and expense-aware market comparisons.

Instead of simply showing farmers which market offers the highest selling price, VayalVetri AI aims to identify which market could provide the highest actual return after transportation, packaging, commission and other expenses.

---

## 🚀 Project Overview

Farmers often face difficulties when deciding where and when to sell their agricultural produce.

Different markets offer different prices, but the market with the highest selling price may not always provide the highest profit because of transportation and other selling expenses.

VayalVetri AI addresses this challenge through:

- Agricultural market price intelligence.
- AI-based price forecasting.
- Net profit estimation.
- Market comparison.
- Farmer-to-buyer connections.
- Tamil and English language support.

**Core idea:** Help farmers make smarter selling decisions and improve their estimated net returns.

---

## ✨ Key Features

### 1. Smart Mandi Intelligence
- Agricultural market price information.
- Crop and market search.
- Market price comparison.
- Historical price visualization.
- Market information with source and update timestamps.

### 2. NetReturn AI
An expense-aware market recommendation engine.

It calculates:

```text
Gross Revenue = Quantity × Selling Price

Total Expenses =
Transport + Packaging + Loading/Unloading
+ Commission + Other Expenses

Estimated Net Return =
Gross Revenue - Total Expenses

Net Return per kg =
Estimated Net Return / Quantity
```

The objective is to identify the market with the best estimated net return rather than simply the highest selling price.

### 3. AI Price Forecasting
- Historical agricultural price analysis.
- Crop price forecasting.
- Market trend identification.
- Forecast visualization.
- Prediction uncertainty where supported by the model.

### 4. Tamil-English AI Assistant
- Tamil language support.
- English language support.
- Agricultural market-related assistance.
- Crop price and market information.
- Net return explanations.

### 5. Farmer-Buyer Marketplace
- Farmer crop listings.
- Buyer crop discovery.
- Crop search and filtering.
- Buyer enquiries.
- Farmer and buyer account management.

### 6. Farmer Dashboard
- Market information.
- Crop-related insights.
- Net return summaries.
- Market recommendations.
- Relevant notifications.

### 7. Admin Dashboard
- User management.
- Crop and market data management.
- Platform monitoring.
- Marketplace administration.

---

## 🛠️ Technology Stack

The following technologies are part of the intended project architecture. Update this section to match the technologies actually implemented in your repository.

| Component | Technology |
|---|---|
| Frontend | React.js, TypeScript |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| Data Fetching | TanStack Query |
| Backend | Node.js, Express.js |
| Backend Language | TypeScript |
| AI/ML | Python, Pandas, NumPy, Scikit-learn |
| Database | PostgreSQL |
| Authentication | JWT-based authentication |
| Charts | Recharts |
| Maps | Leaflet / OpenStreetMap |
| API | REST API |
| Deployment | Docker and suitable cloud hosting |

---

## 🏗️ System Architecture

```text
             FARMERS / BUYERS / ADMINS
                       |
                       v
              REACT FRONTEND
                       |
                       v
                BACKEND API
                NODE + EXPRESS
                       |
          +------------+------------+
          |            |            |
          v            v            v
      DATABASE      AI SERVICE   MARKET DATA
     POSTGRESQL     PYTHON API   INTEGRATIONS
          |            |            |
          +------------+------------+
                       |
                       v
             AGRICULTURAL INSIGHTS
                       |
                       v
              NETRETURN AI
                       |
                       v
             SMART SELLING DECISIONS
```

---

## 📁 Project Structure

The following is a suggested structure. Adjust it to match your actual repository.

```text
VayalVetri-AI/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── contexts/
│   │   ├── types/
│   │   └── utils/
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── services/
│   │   ├── models/
│   │   └── config/
│   └── package.json
│
├── ai-service/
│   ├── models/
│   ├── training/
│   ├── prediction/
│   └── main.py
│
├── docs/
│
├── .env.example
├── .gitignore
└── README.md
```

---

## ⚙️ Installation and Setup

### Prerequisites

Install the following tools:

- Node.js
- npm
- Python 3
- PostgreSQL
- Git

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd VayalVetri-AI
```

### 2. Install frontend dependencies

```bash
cd frontend
npm install
```

### 3. Install backend dependencies

```bash
cd ../backend
npm install
```

### 4. Configure environment variables

Create the required `.env` files using the provided `.env.example` templates.

Example configuration:

```env
NODE_ENV=development
PORT=5000

DATABASE_URL=your_database_connection_string

JWT_SECRET=your_secure_secret

FRONTEND_URL=http://localhost:5173

AI_SERVICE_URL=http://localhost:8000
```

Never commit real credentials or API keys to GitHub.

### 5. Start the frontend

```bash
cd frontend
npm run dev
```

### 6. Start the backend

```bash
cd backend
npm run dev
```

### 7. Start the AI service

If your repository includes a Python FastAPI service:

```bash
cd ai-service
python -m venv venv
```

Activate the virtual environment and install your project's dependencies:

```bash
pip install -r requirements.txt
```

Start the service using the entry point configured in your project.

**Note:** Update these commands to match the actual scripts and directory structure in your repository.

---

## 📊 NetReturn AI – Example

Suppose a farmer wants to sell 500 kg of tomatoes.

| Details | Market A | Market B |
|---|---:|---:|
| Selling price/kg | ₹20 | ₹25 |
| Gross revenue | ₹10,000 | ₹12,500 |
| Total expenses | ₹200 | ₹1,000 |
| Estimated net return | ₹9,800 | ₹11,500 |

Although Market B has higher expenses, it still provides the higher estimated net return in this example.

This demonstrates why comparing actual expenses is important when choosing a market.

*These figures are illustrative, not live market prices.*

---

## 🌐 Potential Data Sources

The platform can integrate suitable agricultural data providers, subject to their availability, access permissions and terms:

- [AGMARKNET](https://agmarknet.gov.in/)
- [data.gov.in](https://www.data.gov.in/)
- [e-NAM](https://www.enam.gov.in/)

Data availability and refresh frequency depend on the respective providers.

---

## 🔐 Security

The platform should implement:

- Secure authentication.
- Role-based access control.
- Password hashing.
- Environment-based configuration.
- Input validation.
- Protected API endpoints.
- Secure database access.
- Appropriate error handling.

---

## 🧪 Testing

Run the tests configured in the individual project directories.

Example:

```bash
npm test
```

Production build:

```bash
npm run build
```

Actual test scripts depend on the repository configuration.

---

## 🗺️ Future Enhancements

- Improved crop price forecasting.
- More agricultural market integrations.
- Weather-based agricultural insights.
- Voice-enabled Tamil assistant.
- Advanced farmer-buyer marketplace.
- Mobile application.
- Personalized market recommendations.
- Expanded support for Indian agricultural markets.

---

## 🎯 Project Vision

Our vision is to empower farmers with accessible agricultural intelligence and help them make better selling decisions.

**VayalVetri AI – Grow Smart. Sell Smart. Earn Better.**

---

## 🤝 Contributing

Contributions, suggestions and improvements are welcome.

1. Fork the repository.
2. Create a new branch.
3. Make your changes.
4. Test your changes.
5. Submit a pull request with a clear description.

---

## 📄 License

Choose and add an appropriate open-source license before publishing this project for public reuse.

---

## 👨‍💻 Project

**Project Name:** VayalVetri AI

**Category:** Smart Agriculture / Artificial Intelligence / Market Intelligence

**Primary Focus:** Agricultural Market Intelligence and Net Profit Optimization

**Languages:** Tamil and English

**Target Region:** Tamil Nadu, India

**Tagline:** Grow Smart. Sell Smart. Earn Better.
