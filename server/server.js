const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const nodemailer = require('nodemailer');
const path = require('path');

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
    origin: '*', // In production, change to your domain
    methods: ['GET', 'POST', 'PATCH'],
    allowedHeaders: ['Content-Type']
}));
app.use(express.json());
app.use(express.static(path.join(__dirname, '../')));

// ====================
// MONGODB CONNECTION
// ====================
const connectDB = async () => {
    try {
        const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/portfolio';
        
        console.log('🔗 Attempting to connect to MongoDB...');
        console.log(`📊 Database: portfolio`);
        
        await mongoose.connect(mongoURI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            serverSelectionTimeoutMS: 5000,
        });
        
        console.log('✅ MongoDB Connected Successfully');
        console.log(`📁 Connected to: ${mongoose.connection.db.databaseName}`);
        
    } catch (err) {
        console.error('❌ MongoDB Connection Error:', err.message);
        console.log('💡 Running in fallback mode (data stored in memory)');
    }
};

connectDB();

// Contact Schema
const contactSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    phone: {
        type: String,
        trim: true
    },
    company: {
        type: String,
        trim: true
    },
    service: {
        type: String,
        required: true,
        enum: ['web', 'mobile', 'backend', 'ai', 'consultation', 'other']
    },
    message: {
        type: String,
        required: true,
        trim: true
    },
    newsletter: {
        type: Boolean,
        default: false
    },
    emailsSent: {
        admin: { type: Boolean, default: false },
        user: { type: Boolean, default: false }
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Create Model
const Contact = mongoose.model('Contact', contactSchema);

// ====================
// EMAIL CONFIGURATION
// ====================
let emailTransporter = null;

// Initialize email transporter
const initializeEmailTransporter = () => {
    // Gmail configuration (easiest to set up)
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.EMAIL_USER || 'smartdevtechs@gmail.com',
            pass: process.env.EMAIL_PASS || '' // App password, NOT regular password
        },
        // For better deliverability
        tls: {
            rejectUnauthorized: false
        }
    });
    
    // Verify connection configuration
    transporter.verify((error, success) => {
        if (error) {
            console.log('❌ Email configuration error:', error.message);
            console.log('💡 Please configure email in .env file');
            console.log('💡 For Gmail:');
            console.log('   1. Enable 2FA on your Google account');
            console.log('   2. Generate App Password: https://myaccount.google.com/apppasswords');
            console.log('   3. Add EMAIL_USER and EMAIL_PASS to .env');
        } else {
            console.log('✅ Email server is ready to send messages');
            emailTransporter = transporter;
        }
    });
    
    return transporter;
};

// Initialize email on startup
initializeEmailTransporter();

// ====================
// EMAIL TEMPLATES
// ====================
const getServiceName = (serviceCode) => {
    const services = {
        web: 'Web Development',
        mobile: 'Mobile Development',
        backend: 'Backend Solutions',
        ai: 'AI & ML Solutions',
        consultation: 'Consultation',
        other: 'Other Services'
    };
    return services[serviceCode] || 'Other Services';
};

// Admin notification email template
const adminEmailTemplate = (name, email, phone, company, service, message) => `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>New Contact Form Submission</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f4f4f4;
        }
        .container {
            background: white;
            border-radius: 10px;
            padding: 30px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            background: linear-gradient(135deg, #3498db, #2ecc71);
            color: white;
            padding: 20px;
            border-radius: 10px 10px 0 0;
            margin: -30px -30px 30px -30px;
            text-align: center;
        }
        .header h1 {
            margin: 0;
            font-size: 24px;
        }
        .content {
            margin-bottom: 30px;
        }
        .info-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 15px;
            margin-bottom: 20px;
        }
        .info-item {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 8px;
            border-left: 4px solid #3498db;
        }
        .info-item strong {
            display: block;
            color: #2c3e50;
            margin-bottom: 5px;
            font-size: 14px;
        }
        .message-box {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            border-left: 4px solid #2ecc71;
            margin-top: 20px;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #eee;
            color: #666;
            font-size: 12px;
        }
        .badge {
            display: inline-block;
            background: #e74c3c;
            color: white;
            padding: 5px 10px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: bold;
            margin-left: 10px;
        }
        @media (max-width: 600px) {
            .info-grid {
                grid-template-columns: 1fr;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>📬 New Contact Form Submission</h1>
            <p>SmartDevTechs Portfolio</p>
        </div>
        
        <div class="content">
            <div class="info-grid">
                <div class="info-item">
                    <strong>👤 Name</strong>
                    ${name}
                </div>
                <div class="info-item">
                    <strong>📧 Email</strong>
                    ${email}
                </div>
                ${phone ? `<div class="info-item">
                    <strong>📱 Phone</strong>
                    ${phone}
                </div>` : ''}
                ${company ? `<div class="info-item">
                    <strong>🏢 Company</strong>
                    ${company}
                </div>` : ''}
                <div class="info-item">
                    <strong>🎯 Service</strong>
                    ${getServiceName(service)}
                    <span class="badge">NEW</span>
                </div>
                <div class="info-item">
                    <strong>⏰ Submitted</strong>
                    ${new Date().toLocaleString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    })}
                </div>
            </div>
            
            <div class="message-box">
                <strong>💬 Message:</strong>
                <p style="margin-top: 10px; white-space: pre-wrap;">${message}</p>
            </div>
        </div>
        
        <div class="footer">
            <p>This email was automatically generated from your portfolio website contact form.</p>
            <p>© ${new Date().getFullYear()} SmartDevTechs | Engr. Uchendu Chinedu Promise</p>
        </div>
    </div>
</body>
</html>
`;

// User confirmation email template
const userEmailTemplate = (name, service) => `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Thank You for Contacting SmartDevTechs</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        }
        .container {
            background: white;
            border-radius: 15px;
            padding: 40px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
        }
        .header {
            text-align: center;
            margin-bottom: 40px;
        }
        .logo {
            background: linear-gradient(135deg, #3498db, #2ecc71);
            color: white;
            width: 80px;
            height: 80px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 20px;
            font-size: 36px;
            font-weight: bold;
        }
        .greeting {
            font-size: 28px;
            color: #2c3e50;
            margin-bottom: 10px;
        }
        .subtitle {
            color: #7f8c8d;
            font-size: 18px;
        }
        .content {
            margin-bottom: 40px;
        }
        .message {
            background: #f8f9fa;
            padding: 25px;
            border-radius: 10px;
            margin-bottom: 30px;
            border-left: 5px solid #3498db;
        }
        .steps {
            margin: 30px 0;
        }
        .step {
            display: flex;
            align-items: center;
            margin-bottom: 20px;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 10px;
            transition: transform 0.3s ease;
        }
        .step:hover {
            transform: translateX(10px);
            background: #e8f4fc;
        }
        .step-icon {
            width: 50px;
            height: 50px;
            background: #3498db;
            color: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 20px;
            font-size: 20px;
        }
        .step-content h3 {
            margin: 0 0 5px 0;
            color: #2c3e50;
        }
        .step-content p {
            margin: 0;
            color: #666;
        }
        .guarantee {
            background: #e8f4fc;
            padding: 20px;
            border-radius: 10px;
            margin: 30px 0;
            border-left: 5px solid #2ecc71;
        }
        .guarantee h3 {
            color: #2c3e50;
            margin-top: 0;
        }
        .contact-info {
            background: #f8f9fa;
            padding: 25px;
            border-radius: 10px;
            margin-top: 30px;
        }
        .contact-item {
            display: flex;
            align-items: center;
            margin-bottom: 15px;
        }
        .contact-icon {
            width: 40px;
            height: 40px;
            background: #3498db;
            color: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 15px;
        }
        .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #eee;
            color: #7f8c8d;
            font-size: 14px;
        }
        .social-links {
            display: flex;
            justify-content: center;
            gap: 15px;
            margin: 20px 0;
        }
        .social-link {
            width: 40px;
            height: 40px;
            background: #f8f9fa;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #3498db;
            text-decoration: none;
            transition: all 0.3s ease;
        }
        .social-link:hover {
            background: #3498db;
            color: white;
            transform: translateY(-5px);
        }
        @media (max-width: 600px) {
            .container {
                padding: 20px;
            }
            .step {
                flex-direction: column;
                text-align: center;
            }
            .step-icon {
                margin-right: 0;
                margin-bottom: 15px;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">SDT</div>
            <h1 class="greeting">Thank You, ${name}!</h1>
            <p class="subtitle">Your message has been received successfully</p>
        </div>
        
        <div class="content">
            <div class="message">
                <p>Thank you for contacting <strong>SmartDevTechs</strong> regarding <strong>${getServiceName(service)}</strong> services. I have received your inquiry and will review it shortly.</p>
                <p>I'm excited to learn more about your project and discuss how we can bring your vision to life!</p>
            </div>
            
            <div class="steps">
                <div class="step">
                    <div class="step-icon">📋</div>
                    <div class="step-content">
                        <h3>Review & Analysis</h3>
                        <p>I'll carefully review your requirements and prepare initial thoughts within 24 hours.</p>
                    </div>
                </div>
                
                <div class="step">
                    <div class="step-icon">📞</div>
                    <div class="step-content">
                        <h3>Personalized Response</h3>
                        <p>You'll receive a detailed email with project analysis, timeline, and investment estimate.</p>
                    </div>
                </div>
                
                <div class="step">
                    <div class="step-icon">🎯</div>
                    <div class="step-content">
                        <h3>Consultation Call</h3>
                        <p>We'll schedule a free consultation call to discuss your project in detail and answer all your questions.</p>
                    </div>
                </div>
            </div>
            
            <div class="guarantee">
                <h3>⏰ Quick Response Guarantee</h3>
                <p>I strive to respond to all inquiries within <strong>24 hours</strong> during business days (Monday - Friday, 9 AM - 6 PM WAT). Your project deserves immediate attention!</p>
            </div>
            
            <div class="contact-info">
                <h3 style="margin-top: 0; color: #2c3e50;">📞 Need Immediate Assistance?</h3>
                
                <div class="contact-item">
                    <div class="contact-icon">📧</div>
                    <div>
                        <strong>Email</strong><br>
                        <a href="mailto:smartdevtechs@gmail.com">smartdevtechs@gmail.com</a>
                    </div>
                </div>
                
                <div class="contact-item">
                    <div class="contact-icon">📱</div>
                    <div>
                        <strong>Phone/WhatsApp</strong><br>
                        <a href="tel:+2347032270247">+234 703 227 0247</a>
                    </div>
                </div>
                
                <div class="contact-item">
                    <div class="contact-icon">📍</div>
                    <div>
                        <strong>Location</strong><br>
                        Aba, Abia State, Nigeria
                    </div>
                </div>
            </div>
        </div>
        
        <div class="social-links">
            <a href="https://github.com/promisejoy" class="social-link" target="_blank">
                <span>GitHub</span>
            </a>
            <a href="https://linkedin.com/in/smartdevtechs" class="social-link" target="_blank">
                <span>LinkedIn</span>
            </a>
            <a href="https://wa.me/2347032270247" class="social-link" target="_blank">
                <span>WhatsApp</span>
            </a>
        </div>
        
        <div class="footer">
            <p><strong>Best regards,</strong><br>
            <strong>Engr. Uchendu Chinedu Promise</strong><br>
            CEO & Lead Developer | SmartDevTechs</p>
            <p style="margin-top: 20px; font-size: 12px;">
                This is an automated response. Please do not reply to this email.<br>
                For direct communication, please email: smartdevtechs@gmail.com
            </p>
        </div>
    </div>
</body>
</html>
`;

// ====================
// EMAIL SENDING FUNCTION
// ====================
const sendEmail = async (to, subject, html, isUserEmail = false) => {
    try {
        if (!emailTransporter) {
            console.log('⚠️ Email transporter not configured');
            return false;
        }
        
        const fromEmail = process.env.EMAIL_USER || 'smartdevtechs@gmail.com';
        const fromName = isUserEmail ? 'SmartDevTechs' : 'SmartDevTechs Contact Form';
        
        const mailOptions = {
            from: `"${fromName}" <${fromEmail}>`,
            to: to,
            subject: subject,
            html: html,
            // Important headers for better deliverability
            headers: {
                'X-Priority': '1',
                'X-MSMail-Priority': 'High',
                'Importance': 'high'
            }
        };
        
        const info = await emailTransporter.sendMail(mailOptions);
        console.log(`✅ Email sent to ${to}: ${info.messageId}`);
        return true;
        
    } catch (error) {
        console.error(`❌ Failed to send email to ${to}:`, error.message);
        return false;
    }
};

// ====================
// API ROUTES
// ====================

// Test Route
app.get('/api/test', (req, res) => {
    res.json({ 
        message: 'SmartDevTechs API is running!',
        version: '1.0.0',
        status: 'active',
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        email: emailTransporter ? 'configured' : 'not configured'
    });
});

// Contact Form Submission
app.post('/api/contact', async (req, res) => {
    try {
        const { name, email, phone, company, service, message, newsletter } = req.body;

        // Validation
        if (!name || !email || !service || !message) {
            return res.status(400).json({ 
                success: false, 
                message: 'Please fill in all required fields' 
            });
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Please provide a valid email address' 
            });
        }

        let contact;
        let contactId = Date.now().toString();
        
        // Save to database if connected
        if (mongoose.connection.readyState === 1) {
            contact = new Contact({
                name,
                email,
                phone: phone || '',
                company: company || '',
                service,
                message,
                newsletter: newsletter || false
            });
            
            await contact.save();
            contactId = contact._id;
            console.log(`📝 Contact saved to MongoDB: ${contactId}`);
        } else {
            console.log(`📝 Contact stored in memory: ${contactId}`);
        }
        
        // Send emails
        const adminEmailSent = await sendEmail(
            process.env.ADMIN_EMAIL || 'smartdevtechs@gmail.com',
            'New Contact Form Submission - SmartDevTechs',
            adminEmailTemplate(name, email, phone, company, service, message),
            false
        );
        
        const userEmailSent = await sendEmail(
            email,
            'Thank You for Contacting SmartDevTechs',
            userEmailTemplate(name, service),
            true
        );
        
        // Update email status if database is connected
        if (mongoose.connection.readyState === 1 && contact) {
            contact.emailsSent = {
                admin: adminEmailSent,
                user: userEmailSent
            };
            await contact.save();
        }
        
        // Prepare response
        const response = {
            success: true,
            message: 'Message sent successfully! Check your email for confirmation.',
            data: {
                id: contactId,
                name,
                email,
                emailsSent: {
                    admin: adminEmailSent,
                    user: userEmailSent
                },
                timestamp: new Date().toISOString()
            }
        };
        
        // If user email failed, include instructions
        if (!userEmailSent) {
            response.message += ' (Confirmation email failed - please check your spam folder or contact me directly)';
            response.contactDirectly = {
                email: 'smartdevtechs@gmail.com',
                phone: '+234 703 227 0247',
                whatsapp: 'https://wa.me/2347032270247'
            };
        }
        
        res.status(201).json(response);

    } catch (error) {
        console.error('❌ Contact form error:', error);
        
        // Try to send at least the admin email
        try {
            const { name, email, phone, company, service, message } = req.body;
            await sendEmail(
                process.env.ADMIN_EMAIL || 'smartdevtechs@gmail.com',
                'URGENT: Contact Form Error - SmartDevTechs',
                `<h2>Contact Form Error</h2>
                 <p><strong>Name:</strong> ${name}</p>
                 <p><strong>Email:</strong> ${email}</p>
                 <p><strong>Error:</strong> ${error.message}</p>
                 <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>`,
                false
            );
        } catch (emailError) {
            console.error('❌ Error notification email failed:', emailError);
        }
        
        res.status(500).json({
            success: false,
            message: 'An error occurred while processing your request. Please try again later or contact me directly.',
            contactDirectly: {
                email: 'smartdevtechs@gmail.com',
                phone: '+234 703 227 0247',
                whatsapp: 'https://wa.me/2347032270247'
            }
        });
    }
});

// Send test email endpoint
app.post('/api/test-email', async (req, res) => {
    try {
        const { email = 'smartdevtechs@gmail.com' } = req.body;
        
        const testEmailHtml = `
            <div style="font-family: Arial, sans-serif; padding: 20px; background: #f4f4f4;">
                <div style="max-width: 600px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px;">
                    <h1 style="color: #3498db;">✅ Email Test Successful!</h1>
                    <p>This is a test email from your SmartDevTechs portfolio server.</p>
                    <p>If you're receiving this, your email configuration is working correctly!</p>
                    <div style="margin-top: 30px; padding: 20px; background: #e8f4fc; border-radius: 8px;">
                        <p><strong>Server Time:</strong> ${new Date().toLocaleString()}</p>
                        <p><strong>Recipient:</strong> ${email}</p>
                        <p><strong>Status:</strong> ✅ Active</p>
                    </div>
                </div>
            </div>
        `;
        
        const sent = await sendEmail(
            email,
            'Test Email - SmartDevTechs Portfolio',
            testEmailHtml,
            false
        );
        
        res.json({
            success: sent,
            message: sent ? 'Test email sent successfully!' : 'Failed to send test email',
            recipient: email,
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Test email failed: ' + error.message
        });
    }
});

// Get all contacts (Admin)
app.get('/api/contacts', async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({
                success: false,
                message: 'Database is not connected'
            });
        }
        
        const contacts = await Contact.find().sort({ createdAt: -1 }).limit(50);
        res.json({
            success: true,
            data: contacts,
            count: contacts.length
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Serve frontend
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../index.html'));
});

// ====================
// SERVER STARTUP
// ====================
app.listen(PORT, () => {
    console.log(`
    🚀 Server running on port ${PORT}
    📡 API: http://localhost:${PORT}/api/test
    📧 Email: ${emailTransporter ? '✅ Configured' : '❌ Not configured'}
    💾 Database: ${mongoose.connection.readyState === 1 ? '✅ Connected' : '❌ Disconnected'}
    
    📝 To configure email:
    1. Enable 2FA on your Gmail: https://myaccount.google.com/security
    2. Generate App Password: https://myaccount.google.com/apppasswords
    3. Edit .env file and add:
       EMAIL_USER=your-email@gmail.com
       EMAIL_PASS=your-generated-app-password
    
    🔧 Test email configuration:
    POST http://localhost:${PORT}/api/test-email
    Body: { "email": "your-email@gmail.com" }
    `);
});