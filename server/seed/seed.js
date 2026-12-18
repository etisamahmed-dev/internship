/**
 * Seeds (or wipes) sample data for local development.
 *   npm run seed           — wipe and repopulate
 *   npm run seed:destroy   — wipe everything
 */
require('dotenv').config();
const connectDB = require('../config/db');
const User = require('../models/User');
const Business = require('../models/Business');
const Category = require('../models/Category');
const Service = require('../models/Service');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Conversation = require('../models/Conversation');

const CATEGORIES = [
  { name: 'Plumbing', icon: '🔧' }, { name: 'Electrical', icon: '⚡' }, { name: 'Cleaning', icon: '🧹' },
  { name: 'AC Repair', icon: '❄️' }, { name: 'Carpentry', icon: '🪚' }, { name: 'Painting', icon: '🎨' }
];

const wipe = () => Promise.all([
  User.deleteMany(), Business.deleteMany(), Category.deleteMany(), Service.deleteMany(),
  Booking.deleteMany(), Review.deleteMany(), Conversation.deleteMany()
]);

async function seed() {
  await connectDB();
  await wipe();

  const cats = await Category.insertMany(CATEGORIES.map(c => ({ ...c, slug: c.name.toLowerCase().replace(/\s+/g, '-') })));
  const cat = Object.fromEntries(cats.map(c => [c.name, c]));

  await User.create({ name: 'Admin', email: 'admin@dispatch.io', password: 'admin123', role: 'admin' });
  const customer = await User.create({ name: 'Ali Raza', email: 'customer@demo.com', password: 'demo123', phone: '0300-1234567', role: 'user', address: 'House 22, Model Town, Lahore' });
  const owner1 = await User.create({ name: 'Aslam Rehman', email: 'provider@demo.com', password: 'demo123', role: 'business' });
  const owner2 = await User.create({ name: 'Sana Iqbal', email: 'sana@demo.com', password: 'demo123', role: 'business' });

  const b1 = await Business.create({ owner: owner1._id, name: 'Rehman Plumbing Co.', category: cat.Plumbing._id, city: 'Lahore',
    description: 'Licensed plumbers serving homes and offices since 2019.', status: 'active', rating: 5, reviewCount: 1 });
  const b2 = await Business.create({ owner: owner2._id, name: 'FreshLine Cleaners', category: cat.Cleaning._id, city: 'Lahore',
    description: 'Reliable home and office cleaning.', status: 'active' });

  const s1 = await Service.create({ business: b1._id, category: cat.Plumbing._id, name: 'Leak Detection & Repair', price: 2500, durationMinutes: 60 });
  const s2 = await Service.create({ business: b1._id, category: cat.Plumbing._id, name: 'Pipe Installation', price: 4200, durationMinutes: 120 });
  await Service.create({ business: b2._id, category: cat.Cleaning._id, name: 'Deep Home Cleaning', price: 3200, durationMinutes: 150 });

  const done = await Booking.create({ ticketNumber: 'WO-1001', user: customer._id, business: b1._id, service: s1._id,
    serviceNameSnapshot: s1.name, priceSnapshot: s1.price, scheduledDate: new Date(Date.now() - 3 * 86400000),
    scheduledTime: '11:00 AM', address: customer.address, status: 'done', reviewed: true });
  await Booking.create({ ticketNumber: 'WO-1002', user: customer._id, business: b1._id, service: s2._id,
    serviceNameSnapshot: s2.name, priceSnapshot: s2.price, scheduledDate: new Date(Date.now() + 86400000),
    scheduledTime: '10:30 AM', address: customer.address, status: 'pending' });
  await Review.create({ booking: done._id, user: customer._id, business: b1._id, rating: 5, text: 'Fixed the leak quickly. Fair price.' });

  await Conversation.create({ user: customer._id, business: b1._id, messages: [
    { sender: customer._id, senderRole: 'user', text: 'Hi, can you come a bit earlier?' },
    { sender: owner1._id, senderRole: 'business', text: 'Sure, we can be there by 9:45.' }
  ] });

  console.log('\n[seed] Done. Sample logins:');
  console.log('  Admin    : admin@dispatch.io / admin123');
  console.log('  Provider : provider@demo.com / demo123');
  console.log('  Customer : customer@demo.com / demo123\n');
  process.exit(0);
}

async function destroy() {
  await connectDB(); await wipe();
  console.log('[seed] All collections wiped.'); process.exit(0);
}

process.argv.includes('--destroy') ? destroy() : seed();
