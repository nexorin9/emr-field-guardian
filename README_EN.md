# EMR Field Guardian - Real-Time EMR Missing Field Early Warning System

Detects in real-time whether required fields are missing in the current chapter as doctors write medical records, sending alerts via shift handover screens or workstation pop-ups, rather than waiting until archiving for quality control才发现。

## Features

- **Real-Time Detection**: Monitors required fields as doctors write medical records in real-time
- **Configurable Rules**: Supports YAML/JSON rule configuration, covering chapters such as history of present illness, past history, physical examination, and surgical records
- **Multi-Channel Push**: Supports WebSocket real-time push, email, WeChat Work, and other notification channels
- **Alert Escalation**: Automatically escalates alerts when not handled in time (charge nurse → department director → medical affairs office)
- **Statistical Reports**: Generates quality control statistics by department, doctor, and time period
- **Browser Extension**: Supports Tampermonkey script format for real-time missing field detection in EMR editors

## Tech Stack

- Node.js + Express (backend API)
- WebSocket (real-time push)
- SQLite (data storage)
- Vanilla HTML/CSS/JS (web interface)

## Quick Start

### Installation

```bash
npm install
```

### Configure Rules

Edit `src/config/default-rules.yaml` or use the web interface for configuration.

### Start Service

```bash
npm start
```

Visit http://localhost:3000 to access the rule configuration page.

### CLI Usage

```bash
# Detect a single medical record
bin/cli.js detect <medical record file path>

# Batch detection
bin/cli.js batch-detect <directory path>

# View alerts
bin/cli.js alerts --status pending

# Export alert report
bin/cli.js alerts --export report.csv

# View statistics
bin/cli.js stats

# List all rules
bin/cli.js rules --list
```

## Project Structure

```
emr-field-guardian/
├── src/
│   ├── models/          # Data models
│   ├── engine/          # Rule engine
│   ├── detector/        # Chapter completeness detector
│   ├── storage/         # Alert storage
│   ├── push/            # WebSocket push
│   ├── api/              # Express API
│   ├── adapters/         # Notification adapters
│   ├── parser/          # Medical record parser
│   ├── reports/         # Statistical reports
│   ├── analytics/       # Trend analysis
│   └── utils/           # Utilities
├── public/              # Web interface
├── bin/                  # CLI entry point
├── data/                # Data directory
├── examples/            # Configuration examples
└── tests/               # Tests
```

## Use Cases

- Real-time display of missing field alerts on shift handover screens at nursing stations
- Pop-up missing field reminders when doctors write medical records at workstations
- Quality control department configures and manages required field rules
- Department directors view medical record completeness trends within their departments

## License

MIT
