import mongoose from 'mongoose';
import env from '@/configs/env';
import password from '@/lib/password';
import logger from '@/configs/logger';

// Define the schemas for seeding
const userSchema = new mongoose.Schema(
  {
    name: String,
    email: String,
    rahatRole: String,
    emailVerified: Boolean,
    role: String,
  },
  {
    timestamps: true,
    collection: 'user',
  }
);

const accountSchema = new mongoose.Schema(
  {
    accountId: String,
    providerId: String,
    userId: mongoose.Schema.Types.ObjectId,
    password: String,
  },
  {
    timestamps: true,
    collection: 'account',
  }
);

const UserModel = mongoose.model('user', userSchema);
const AccountModel = mongoose.model('account', accountSchema);

async function seedDatabase() {
  try {
    // Connect to MongoDB
    const mongoUri = env.MONGO_URI!;
    await mongoose.connect(mongoUri);
    logger.info('Connected to MongoDB');

    // Seed data only if it collection is empty
    const userCount = await UserModel.countDocuments();
    const accountCount = await AccountModel.countDocuments();
    if (userCount > 0 || accountCount > 0) {
      logger.info('Data already seeded');
      return;
    }

    // Hash the default password
    const hashedPassword = await password.hash('admin1234');
    const accountId = new mongoose.Types.ObjectId().toString(); // generate a new account id
    // Create user
    const user = await UserModel.create({
      name: 'Collector Raipur',
      email: 'collector@rahat.com',
      rahatRole: 'collector',
      jurisdiction: 'raipur',
      emailVerified: true,
      role: 'admin',
    });
    logger.info('User seeded successfully');

    // Create account
    const account = await AccountModel.create({
      accountId: accountId,
      providerId: 'credential',
      userId: user._id,
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    logger.info('Account seeded successfully');

    logger.info('Database seeding completed successfully!');
    logger.info('\nSeeded Data:');
    logger.info('User:', {
      _id: user._id,
      name: user.name,
      rahatRole: user.rahatRole,
      email: user.email,
      role: user.role,
    });
    logger.info('Account:', {
      _id: account._id,
      accountId: account.accountId,
      providerId: account.providerId,
      userId: account.userId,
    });
  } catch (error) {
    logger.error('Error seeding database:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    logger.info('Disconnected from MongoDB');
  }
}

// Run the seed function
seedDatabase();
