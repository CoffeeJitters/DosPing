# DosPing - Appointment Scheduling with Automated Reminders

A clean, production-ready MVP for appointment scheduling with automated multilingual SMS reminders. Inspired by Acuity Scheduling but stripped down to essential components.

## Features

- **Online Booking**: Customers can book appointments 24/7 from your personalized booking page
- **Automatic SMS Reminders**: Confirmation and reminder messages sent automatically
- **Bilingual Support**: Full English and Spanish support based on customer preference
- **Simple Admin Dashboard**: Manage services, appointments, and message templates
- **Multi-tenant Architecture**: Secure data isolation with Row Level Security

## Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **SMS**: Twilio
- **Deployment**: Vercel (with Cron for reminders)

## Getting Started

### Prerequisites

- Node.js 18+
- A Supabase account
- A Twilio account (for SMS)
- Vercel account (for deployment with Cron)

### 1. Clone and Install

```bash
git clone <your-repo>
cd dosping-scheduling
npm install
```

### 2. Set Up Supabase

1. Create a new Supabase project
2. Run the SQL schema in `supabase/schema.sql` in the SQL Editor
3. Copy your project URL and keys

### 3. Configure Environment

Create a `.env.local` file:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Twilio (optional for development)
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=+1234567890

# Cron Security
CRON_SECRET=generate_a_random_string

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Run Development Server

```bash
npm run dev
```

Visit `http://localhost:3000`

## Project Structure

```
├── app/
│   ├── (auth)/           # Auth pages (login, signup)
│   ├── app/              # Admin dashboard
│   │   ├── appointments/ # Appointment management
│   │   ├── services/     # Service management
│   │   ├── templates/    # Message template editor
│   │   ├── messages/     # Message logs
│   │   └── settings/     # Business settings
│   ├── api/
│   │   ├── book/         # Public booking API
│   │   └── reminders/    # Reminder dispatch (Cron)
│   └── book/[businessId] # Public booking page
├── components/
│   ├── booking/          # Booking form components
│   └── dashboard/        # Dashboard components
├── lib/
│   ├── supabase/         # Supabase clients
│   ├── utils/            # Utility functions
│   ├── types.ts          # TypeScript types
│   ├── constants.ts      # App constants
│   └── twilio.ts         # Twilio integration
└── supabase/
    └── schema.sql        # Database schema
```

## Deployment

### Deploy to Vercel

1. Push to GitHub
2. Import to Vercel
3. Add environment variables
4. Deploy

The Vercel Cron job will automatically run every minute to dispatch pending reminders.

### Manual Reminder Dispatch

For testing, you can manually trigger the reminder dispatcher:

```bash
curl -X GET "http://localhost:3000/api/reminders/dispatch" \
  -H "Authorization: Bearer your_cron_secret"
```

## Database Schema

The application uses these main tables:

- `businesses` - Business settings and configuration
- `services` - Bookable services
- `availability_rules` - Weekly availability schedule
- `appointments` - Booked appointments
- `message_templates` - SMS templates (EN/ES)
- `message_jobs` - Queued messages for dispatch
- `message_logs` - Message delivery audit log

All tables have Row Level Security (RLS) for multi-tenant isolation.

## Message Templates

Default templates are automatically created for each business:

**Confirmation (EN)**:
> Hi {customer_name}, your appointment with {business_name} is confirmed for {date} at {time}. Reply STOP to opt out.

**Reminder (EN)**:
> Reminder: you have an appointment with {business_name} on {date} at {time}. See you soon.

Templates support variables:
- `{customer_name}` - Customer's name
- `{business_name}` - Business name
- `{date}` - Formatted appointment date
- `{time}` - Formatted appointment time

## TODO / Future Enhancements

- [ ] Email notifications alongside SMS
- [ ] Cancellation/rescheduling by customers
- [ ] Buffer time between appointments
- [ ] Multiple team members
- [ ] Payment integration
- [ ] Calendar sync (Google, Outlook)
- [ ] Custom availability overrides
- [ ] Analytics dashboard

## License

MIT

