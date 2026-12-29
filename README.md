# 🛡️ SentinelAI-SOC
### AI-Powered Security Operations Center

SentinelAI-SOC is an AI-assisted Security Operations Center platform designed to detect, analyze, prioritize, and investigate cybersecurity threats. It combines rule-based detection, machine learning, anomaly detection, and explainable AI to help security analysts monitor events and manage incidents through a centralized dashboard.

---

## 🚀 Key Features

- **Real-Time Log Monitoring:** Ingest and monitor security logs.
- **AI-Based Threat Detection:** Detect suspicious activities using machine learning.
- **Anomaly Detection:** Identify unusual behavior using Isolation Forest.
- **Threat Classification:** Classify security events using Random Forest.
- **Risk Assessment:** Calculate risk scores to prioritize security threats.
- **Alert Management:** Generate, prioritize, and correlate security alerts.
- **Incident Management:** Create, track, and investigate security incidents.
- **MITRE ATT&CK Mapping:** Map detected activities to relevant attack techniques.
- **SHAP Explainability:** Understand the factors influencing ML predictions.
- **Investigation Assistant:** Provide rule-based investigation guidance.
- **Role-Based Access Control:** Separate Admin and Analyst permissions.
- **Security Dashboard:** Visualize alerts, incidents, detection results, and reports.

## 🛠️ Technology Stack

| Component | Technologies |
|---|---|
| Frontend | React.js, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Machine Learning | Python, Scikit-learn |
| ML Models | Isolation Forest, Random Forest |
| Explainable AI | SHAP |
| ML API | FastAPI |
| Authentication | JWT, RBAC, bcrypt |
| Visualization | Recharts, Lucide React |

## 🏗️ System Architecture

```text
        Security Log Sources
                 |
                 v
        React Frontend
                 |
                 v
        Node.js + Express
                 |
        Log Ingestion
                 |
        Normalization
                 |
          +------+------+
          |             |
          v             v
     Rule Engine    ML Service
                    FastAPI
                       |
               +-------+-------+
               |               |
               v               v
          Isolation        Random Forest
           Forest           Classifier
               |               |
               +-------+-------+
                       |
                       v
                Risk Assessment
                       |
                       v
                 Alert Engine
                       |
                       v
               Incident Correlation
                       |
                       v
                MITRE ATT&CK
                       |
                       v
                SHAP Explainability
                       |
                       v
              Investigation & Reports
                       |
                       v
                  MongoDB
```

## 📸 Project Screenshots

### 1. Security Dashboard
![Dashboard](docs/screenshots/01-dashboard.png)

### 2. Incident Management
![Incident Detail](docs/screenshots/02-incident-detail.png)

### 3. SHAP Explainability
![SHAP Explainability](docs/screenshots/03-shap-explainability.png)

### 4. Alert Management
![Alert Detail](docs/screenshots/04-alert-detail.png)

### 5. Log Ingestion
![Log Ingestion](docs/screenshots/05-log-ingestion.png)

## ⚙️ Installation and Setup

### Prerequisites

Install the following:

- Node.js 18 or higher
- Python 3.10 or higher
- MongoDB 6 or higher
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/khushpreet25/SentinelAI-SOC.git
cd SentinelAI-SOC
```

### 2. Configure Backend

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and configure your MongoDB URI, JWT secret, and demo account credentials.

Never upload your actual `.env` file.

### 3. Start the ML Service

Open a separate terminal:

```bash
cd ml-service
pip install -r requirements.txt
python -m uvicorn app.main:app --port 8000
```

### 4. Start the Backend

Open another terminal:

```bash
cd backend
npm install
npm start
```

### 5. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

### 6. Access the Application

Open your browser:

http://localhost:5173

Ensure MongoDB is running before starting the backend.

## 🧪 Testing

The backend includes an end-to-end API test suite.

Run:

```bash
cd backend
npm test
```

The project includes 49 API checks. See `docs/testing.md` for testing details.

## 🔐 Security Features

- JWT-based authentication
- Password hashing using bcrypt
- Role-Based Access Control
- Protected API routes
- Input validation
- Security log auditing
- Detection rule management

## 🎯 Project Objectives

1. Automate security event analysis.
2. Identify suspicious activities using machine learning.
3. Improve alert prioritization through risk scoring.
4. Correlate related alerts into incidents.
5. Provide explainable threat detection.
6. Support security analysts with investigation guidance.

## ⚠️ Limitations

- Machine learning models use synthetic training data.
- Detection performance requires evaluation on real-world datasets before production use.
- Investigation assistance and attack stories are template/rule-based, not LLM-generated.
- Remediation suggestions are recommendations and are not automatically executed.
- The platform is an educational project, not a production-ready SOC replacement.

## 🔮 Future Scope

- Integration with real-world log sources.
- Advanced threat intelligence integration.
- Improved multi-source attack correlation.
- Automated incident response with analyst approval.
- Model retraining using real-world labelled datasets.
- Email and Slack security notifications.

## 📚 Documentation

Additional technical documentation is available in the `docs/` directory:

- Architecture documentation
- API documentation
- Database design
- ML methodology
- Testing documentation
- GitHub workflow
- Viva and demo script

## 👩‍💻 Contributors

See [CONTRIBUTIONS.md](CONTRIBUTIONS.md) for module responsibilities and contribution details.

---

**SentinelAI-SOC — Making Security Operations Smarter with AI.**
