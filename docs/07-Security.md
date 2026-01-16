# Security

### Security Rules
- ❌ ห้าม expose ClickUp Token ไปที่ Frontend
- ❌ ห้าม commit token ลง Git

## Token Handling
- ClickUp Token stored in ENV only
- Never stored in DB or Frontend

## Network Security
- Frontend cannot access DB directly
- Data_Service is read-only

## Future Enhancements
- JWT Authentication
- Role-based access control (RBAC)
