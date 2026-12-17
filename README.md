
# Ruby – AI Parenting & Child Companion

**Interactive storytelling for children. Intelligent guidance for parents.**

Ruby is an AI-powered, voice-first interactive storytelling and parenting guidance platform designed for children aged 6–8 and their parents.

The product combines interactive storytelling, emotional development, and AI-assisted parenting guidance within a child-centred digital environment, with parental involvement and responsible AI principles at its core.

## Live Demo

[Explore Ruby](https://ruby-kids.vercel.app)

The application is currently available in Persian with full right-to-left (RTL) support.

## Product Overview

Ruby aims to support children's emotional and social development through age-appropriate interactive storytelling and AI-powered conversations, while providing parents with intelligent guidance to better understand and respond to their children's emotional and behavioural needs.

The product is designed around two complementary experiences:

- **Child Experience:** An engaging, voice-first environment where children interact with stories, explore emotions, and participate in age-appropriate conversations.
- **Parent Experience:** A dedicated environment where parents manage their children's profiles and receive AI-assisted psychological and parenting guidance.

## Key Features

### Parent Experience

- Parent account registration and authentication
- Personalised parent dashboard
- Child profile creation and management
- Support for multiple child profiles
- AI-assisted parenting and psychological guidance
- Parental involvement and oversight of the child's experience

### Child Experience

- AI-powered interactive storytelling
- Voice-first interaction
- Age-appropriate conversations
- Emotion-focused storytelling
- Support for emotional expression and social development
- Child-friendly and age-appropriate user interface

### Platform Features

- Persian-language interface with full RTL support
- Supabase-based authentication and data persistence
- Responsive user interface
- Progressive Web App (PWA) support
- Fallback demo mode
- Cloud deployment on Vercel

## AI Safety & Responsible AI

Ruby is designed with a human-centred and responsible approach to AI product development, particularly given the sensitivity of applications involving children and psychological guidance.

The product's design principles include:

- Child safety and age-appropriate interactions
- Parental involvement and human oversight
- Responsible AI-generated content
- Privacy-conscious handling of personal information
- Avoidance of harmful or inappropriate guidance
- Clear boundaries between AI-assisted guidance and professional psychological services

Ruby is intended to complement parental support and professional guidance, not to replace qualified psychologists, therapists, or healthcare professionals.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React |
| Programming Language | TypeScript |
| Build Tool | Vite |
| UI and Styling | Tailwind CSS |
| Backend Platform | Supabase |
| Database | PostgreSQL |
| Authentication | Supabase Auth |
| Routing | React Router |
| AI Capabilities | Conversational AI and Interactive Storytelling |
| Deployment | Vercel |
| Version Control | Git and GitHub |

## System Architecture

Ruby follows a modular architecture that separates the user experience, application logic, AI capabilities, authentication, and data management.

The main architectural components include:

- Parent-facing application
- Child-facing interactive experience
- Application and product logic
- Conversational AI and storytelling capabilities
- Authentication and user management
- Child profile and application data management
- Cloud-based deployment infrastructure

This modular approach supports maintainability, scalability, and future product development.

## Product Development Lifecycle

Ruby has been developed from an initial product concept into a functional Minimum Viable Product (MVP).

The development lifecycle included:

1. Product vision and concept definition
2. User needs and requirements analysis
3. Product scope and MVP definition
4. User experience and interaction design
5. Technical architecture and technology selection
6. AI interaction and responsible AI design
7. Incremental development and integration
8. Functional testing and validation
9. Cloud deployment and MVP delivery

## Running Locally

Clone the repository:

```bash
git clone https://github.com/kavehakimi/ruby-ai-parenting-child-companion.git
cd ruby-ai-parenting-child-companion
```

Install dependencies:

```bash
npm install
```

Create a local environment configuration file:

```bash
cp .env.example .env.local
```

Start the development server:

```bash
npm run dev
```

If Supabase configuration is unavailable, the application automatically runs in demo mode.

## Supabase Configuration

Add the following environment variables to the `.env.local` file:

```bash
VITE_SUPABASE_URL=https://PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
VITE_AUTH_MODE=supabase
```

Use your own Supabase project URL and publishable key.

Never expose private API keys, service-role keys, or other sensitive credentials in frontend code or public repositories.

## Deployment on Vercel

The application is configured for deployment on Vercel using the following settings:

- Framework Preset: `Vite`
- Build Command: `npm run build`
- Output Directory: `dist`
- Install Command: `npm install`

Configure the required environment variables in the Vercel project settings.

The `vercel.json` configuration supports client-side routing and prevents 404 errors when refreshing internal application pages.

The application URL must also be authorised in the Supabase Auth Redirect URLs configuration.

## Project Status

**Current Stage: Functional MVP – Completed and Deployed**

The initial MVP development phase has been completed, and the application has been deployed to a live cloud environment.

The current release provides a foundation for further product validation, user feedback, AI quality evaluation, and future development.

## Future Development Roadmap

Potential areas for future development include:

- Enhanced personalisation of interactive stories
- Adaptive storytelling based on children's individual needs
- Improved conversational AI capabilities
- Enhanced parental insights and reporting
- Expanded AI safety and content evaluation mechanisms
- Collaboration with child psychology and educational specialists
- Multilingual support
- Further performance and scalability improvements
- Structured user testing and product validation

## Product Leadership & Contributions

**Kaveh Hakimi Firooz – Head of AI Products**

Led the product development lifecycle from initial concept to functional MVP delivery.

Key responsibilities and contributions included:

- Product vision, strategy, and roadmap definition
- Business and user requirements analysis
- MVP scope definition and prioritisation
- AI product design and interaction requirements
- User experience and functional specification
- Technical architecture and technology selection
- Responsible AI and human-centred design considerations
- Development coordination and product validation
- MVP deployment and delivery

## Disclaimer

Ruby is an AI-assisted storytelling and parenting guidance product currently at the MVP stage.

It is not a medical device, diagnostic tool, or substitute for professional psychological assessment, therapy, or medical advice.
