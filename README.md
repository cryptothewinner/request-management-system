# Request Management System (ITSM)

A comprehensive Request Management System built with Next.js, Prisma, and SAP Integration capabilities.

## Features

- **Ticket Management:** Create, view, update, and track incident and change requests.
- **SLA Tracking:** Advanced SLA calculations based on priority and ticket type.
- **Role-Based Access:** Differential access for Customers, Consultants, Service Desk, and Admins.
- **SAP Integration:** Ready for direct connection to SAP Solution Manager (SolMan) via OData.
- **Assignment Handling:** Hierarchical assignment flow (Category -> Team -> Consultant).

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL Database
- (Optional) VPN connection for real SAP integration

### Installation

1.  Clone the repository:
    ```bash
    git clone https://github.com/yourusername/request-management-system.git
    cd request-management-system
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

3.  Configure Environment Variables:
    - Create a `.env` file based on `.env.example` (if provided) or set the following:
      ```env
      DATABASE_URL="postgresql://user:password@localhost:5432/itsm_db"
      
      # SAP Configuration
      SAP_ODATA_URL="https://solmandev.btctr.local:50001/sap/opu/odata/sap/ZITSM_CR_INCIDENT_SRV"
      SAP_USER="your_sap_user"
      SAP_PASSWORD="your_sap_password"
      SAP_MOCK_MODE=true  # Set to false for real SAP connection
      ```

4.  Run Database Migrations:
    ```bash
    npx prisma generate
    npx prisma db push
    ```

5.  Start the Development Server:
    ```bash
    npm run dev
    ```

    Open [http://localhost:3000](http://localhost:3000) with your browser.

## Project Structure

- `src/app`: Next.js App Router pages and API routes.
- `src/lib`: Utility functions, configuration (SLA, status transitions), and services (SAP, Ticket).
- `src/components`: Reusable UI components.
- `prisma`: Database schema.

## Status

This project is currently in the **Verification** phase for SAP Integration.
- **Mock Mode:** Fully functional for local testing and UI development.
- **Real Mode:** Verified for VPN connectivity to SAP backend.

## License

[MIT](LICENSE)
