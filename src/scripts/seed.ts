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
    jurisdiction: String,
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

// Tehsildar data from CSV
const tehsildarData = [
  { name: 'तहसीलदार रायपुर', jurisdiction: 'raipur' },
  { name: 'अतिरिक्त तह्सीलदार रायपुर', jurisdiction: 'raipur' },
  { name: 'आतिरिक्त तहसीलदार 01 रायपुर', jurisdiction: 'raipur' },
  { name: 'अतिरिक्त तह्सीलदार रायपुर 02', jurisdiction: 'raipur' },
  { name: 'आतिरिक्त तहसीलदार 03 रायपुर', jurisdiction: 'raipur' },
  { name: 'आतिरिक्त तहसीलदार 04 रायपुर', jurisdiction: 'raipur' },
  { name: 'नायब तहसीलदार रायपुर 5', jurisdiction: 'raipur' },
  { name: 'नायब तहसीलदार रायपुर-02-A', jurisdiction: 'raipur' },
  { name: 'नायाब तहसीलदार 02AA', jurisdiction: 'raipur' },
  { name: 'नायब तहसीलदार 8A रायपुर', jurisdiction: 'raipur' },
  { name: 'तहसीलदार नजूल रायपुर', jurisdiction: 'raipur' },
  { name: 'तहसीलदार आरंग', jurisdiction: 'arang' },
  { name: 'नायब तहसीलदार आरंग', jurisdiction: 'arang' },
  { name: 'नायब तहसीलदार समोदा', jurisdiction: 'samoda' },
  { name: 'तहसीलदार मंदिर हसौद', jurisdiction: 'mandir-hasoud' },
  { name: 'नायब तहसीलदार - 1 मंदिर हसौद', jurisdiction: 'mandir-hasoud' },
  { name: 'नायब तहसीलदार मंदिर हसौद', jurisdiction: 'mandir-hasoud' },
  { name: 'तह्सीलदार अभनपुर', jurisdiction: 'abhanpur' },
  { name: 'अतिरिक्त तहसीलदार अभनपुर उप तहसील खोरपा', jurisdiction: 'abhanpur' },
  { name: 'नायब तहसीलदार अभनपुर 03', jurisdiction: 'abhanpur' },
  { name: 'नायब तहसीलदार अभनपुर 04', jurisdiction: 'abhanpur' },
  { name: 'तहसीलदार खरोरा', jurisdiction: 'kharora' },
  { name: 'नायब तहसीलदार खरोरा', jurisdiction: 'kharora' },
  { name: 'नायब तहसीलदार उप तहसील सारागांव', jurisdiction: 'saragaon' },
  { name: 'तह्सीलदार धरसीवा', jurisdiction: 'dharasiva' },
  { name: 'नायब तहसीलदार 02 धरसीवा', jurisdiction: 'dharasiva' },
  { name: 'अतिरिक्त तहसीलदार धरसींवा 05', jurisdiction: 'dharasiva' },
  { name: 'तहसीलदार तिल्दा', jurisdiction: 'tilda' },
  { name: 'नायब तह्सीलदार तिल्दा', jurisdiction: 'tilda' },
  { name: 'नायब तह्सीलदार -02 तिल्दा-नेवरा', jurisdiction: 'tilda' },
  { name: 'तहसीलदार गोबरा नवापारा', jurisdiction: 'gobra-navapara' },
  { name: 'नयाब तहसीलदार गोबरा नवापारा', jurisdiction: 'gobra-navapara' },
  { name: 'नायब तहसीलदार गोबरा नवापारा 02', jurisdiction: 'gobra-navapara' },
  {
    name: 'नायब तहसीलदार गोबरा नवापारा जिला रायपुर छत्तीसगढ़',
    jurisdiction: 'gobra-navapara',
  },
];

// SDM data
const sdmData = [
  { name: 'SDM रायपुर', email: 'sdm-raipur@rahat.com', jurisdiction: 'raipur' },
  { name: 'SDM तिल्दा', email: 'sdm-tilda@rahat.com', jurisdiction: 'tilda' },
  {
    name: 'SDM अभनपुर',
    email: 'sdm-abhanpur@rahat.com',
    jurisdiction: 'abhanpur',
  },
  {
    name: 'SDM मंदिर हसौद',
    email: 'sdm-mandir-hasoud@rahat.com',
    jurisdiction: 'mandir-hasoud',
  },
];

// Other roles data
const otherRolesData = [
  {
    name: 'Collector Raipur',
    email: 'collector@rahat.com',
    rahatRole: 'collector',
    jurisdiction: 'raipur',
  },
  {
    name: 'Additional Collector Raipur',
    email: 'additional-collector@rahat.com',
    rahatRole: 'additional-collector',
    jurisdiction: 'raipur',
  },
  {
    name: 'Rahat Shakha',
    email: 'rahat-shakha@rahat.com',
    rahatRole: 'rahat-shakha',
    jurisdiction: 'raipur',
  },
  {
    name: 'OIC',
    email: 'oic@rahat.com',
    rahatRole: 'oic',
    jurisdiction: 'raipur',
  },
];

async function seedDatabase() {
  try {
    // Connect to MongoDB
    const mongoUri = env.MONGO_URI!;
    await mongoose.connect(mongoUri);
    logger.info('Connected to MongoDB');

    // Clear existing data
    await UserModel.deleteMany({});
    await AccountModel.deleteMany({});
    logger.info('Cleared existing data');

    // Hash the default password
    const hashedPassword = await password.hash('admin1234');

    // Create users array to store all created users
    const createdUsers = [];

    // Create SDMs
    logger.info('Creating SDMs...');
    for (const sdm of sdmData) {
      const user = await UserModel.create({
        name: sdm.name,
        email: sdm.email,
        rahatRole: 'sdm',
        jurisdiction: sdm.jurisdiction,
        emailVerified: true,
        role: 'user',
      });

      const accountId = new mongoose.Types.ObjectId().toString();
      await AccountModel.create({
        accountId: accountId,
        providerId: 'credential',
        userId: user._id,
        password: hashedPassword,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      createdUsers.push({ user, role: 'sdm' });
      logger.info(`Created SDM: ${sdm.name} (${sdm.jurisdiction})`);
    }

    // Create Tehsildars
    logger.info('Creating Tehsildars...');
    for (let i = 0; i < tehsildarData.length; i++) {
      const tehsildar = tehsildarData[i];
      const user = await UserModel.create({
        name: tehsildar.name,
        email: `tehsildar-${i + 1}-${tehsildar.jurisdiction}@rahat.com`,
        rahatRole: 'tehsildar',
        jurisdiction: tehsildar.jurisdiction,
        emailVerified: true,
        role: 'user',
      });

      const accountId = new mongoose.Types.ObjectId().toString();
      await AccountModel.create({
        accountId: accountId,
        providerId: 'credential',
        userId: user._id,
        password: hashedPassword,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      createdUsers.push({ user, role: 'tehsildar' });
      logger.info(
        `Created Tehsildar: ${tehsildar.name} (${tehsildar.jurisdiction})`
      );
    }

    // Create other roles
    logger.info('Creating other roles...');
    for (const roleData of otherRolesData) {
      const user = await UserModel.create({
        name: roleData.name,
        email: roleData.email,
        rahatRole: roleData.rahatRole,
        jurisdiction: roleData.jurisdiction,
        emailVerified: true,
        role: roleData.rahatRole === 'collector' ? 'admin' : 'user',
      });

      const accountId = new mongoose.Types.ObjectId().toString();
      await AccountModel.create({
        accountId: accountId,
        providerId: 'credential',
        userId: user._id,
        password: hashedPassword,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      createdUsers.push({ user, role: roleData.rahatRole });
      logger.info(`Created ${roleData.rahatRole}: ${roleData.name}`);
    }

    logger.info('Database seeding completed successfully!');
    logger.info('\nSeeded Data Summary:');
    logger.info(`- SDMs: ${sdmData.length}`);
    logger.info(`- Tehsildars: ${tehsildarData.length}`);
    logger.info(`- Other roles: ${otherRolesData.length}`);
    logger.info(`- Total users: ${createdUsers.length}`);

    logger.info('\nJurisdiction Distribution:');
    const jurisdictionCount: Record<string, number> = {};
    createdUsers.forEach(({ user }) => {
      const jurisdiction = user.jurisdiction || 'unknown';
      jurisdictionCount[jurisdiction] =
        (jurisdictionCount[jurisdiction] || 0) + 1;
    });

    Object.entries(jurisdictionCount).forEach(([jurisdiction, count]) => {
      logger.info(`  ${jurisdiction}: ${count} users`);
    });

    logger.info('\nDefault password for all users: admin1234');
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
