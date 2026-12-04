import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding BookBridge database...');

  const categoriesData = [
    { name: 'eBooks / Notes', slug: 'ebooks-notes', icon: 'tablet', sortOrder: 1, description: 'Digital study notes, PDFs, and eBooks' },
    { name: 'Textbooks', slug: 'textbooks', icon: 'book-open', sortOrder: 2, description: 'School and college curriculum textbooks' },
    { name: 'Reference', slug: 'reference', icon: 'library', sortOrder: 3, description: 'Encyclopedias, guides, and reference manuals' },
    { name: 'Competitive Exams', slug: 'competitive-exams', icon: 'award', sortOrder: 4, description: 'JEE, NEET, UPSC, GATE, SSC, and CAT prep' },
    { name: 'Fiction', slug: 'fiction', icon: 'sparkles', sortOrder: 5, description: 'Novels, short stories, and literature' },
    { name: 'Kids', slug: 'kids', icon: 'smile', sortOrder: 6, description: 'Children storybooks and early learning' },
    { name: 'Engineering', slug: 'engineering', icon: 'cpu', sortOrder: 7, description: 'Computer science, mechanical, civil, and ECE books' },
    { name: 'Medical', slug: 'medical', icon: 'heart-pulse', sortOrder: 8, description: 'MBBS, nursing, pharmacy, and anatomy texts' },
    { name: 'Other', slug: 'other', icon: 'layers', sortOrder: 9, description: 'Dictionaries, skill development, and general reads' },
  ];

  const categories = {};
  for (const cat of categoriesData) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, icon: cat.icon, sortOrder: cat.sortOrder, description: cat.description },
      create: cat,
    });
    categories[cat.slug] = saved;
  }

  const subjectsData = [
    { name: 'Mathematics', slug: 'mathematics', categorySlug: 'textbooks' },
    { name: 'Physics', slug: 'physics', categorySlug: 'textbooks' },
    { name: 'Chemistry', slug: 'chemistry', categorySlug: 'textbooks' },
    { name: 'Biology', slug: 'biology', categorySlug: 'medical' },
    { name: 'Computer Science', slug: 'computer-science', categorySlug: 'engineering' },
    { name: 'Data Structures & Algorithms', slug: 'data-structures-algorithms', categorySlug: 'engineering' },
    { name: 'Electronics & Circuits', slug: 'electronics-circuits', categorySlug: 'engineering' },
    { name: 'Anatomy & Physiology', slug: 'anatomy-physiology', categorySlug: 'medical' },
    { name: 'UPSC & General Studies', slug: 'upsc-general-studies', categorySlug: 'competitive-exams' },
    { name: 'JEE & NEET Prep', slug: 'jee-neet-prep', categorySlug: 'competitive-exams' },
    { name: 'English Literature', slug: 'english-literature', categorySlug: 'fiction' },
    { name: 'Early Reading & Phonics', slug: 'early-reading-phonics', categorySlug: 'kids' },
    { name: 'Handwritten Study Notes', slug: 'handwritten-study-notes', categorySlug: 'ebooks-notes' },
    { name: 'Dictionaries & Grammar', slug: 'dictionaries-grammar', categorySlug: 'reference' },
  ];

  const subjects = {};
  for (const sub of subjectsData) {
    const saved = await prisma.subject.upsert({
      where: { slug: sub.slug },
      update: { name: sub.name, categoryId: categories[sub.categorySlug].id },
      create: {
        name: sub.name,
        slug: sub.slug,
        categoryId: categories[sub.categorySlug].id,
      },
    });
    subjects[sub.slug] = saved;
  }

  const locationsData = [
    { city: 'Mumbai', state: 'Maharashtra', country: 'India', pincodePrefix: '400', latitude: 19.076, longitude: 72.8777 },
    { city: 'Pune', state: 'Maharashtra', country: 'India', pincodePrefix: '411', latitude: 18.5204, longitude: 73.8567 },
    { city: 'Nagpur', state: 'Maharashtra', country: 'India', pincodePrefix: '440', latitude: 21.1458, longitude: 79.0882 },
    { city: 'New Delhi', state: 'Delhi', country: 'India', pincodePrefix: '110', latitude: 28.6139, longitude: 77.209 },
    { city: 'Bengaluru', state: 'Karnataka', country: 'India', pincodePrefix: '560', latitude: 12.9716, longitude: 77.5946 },
    { city: 'Hyderabad', state: 'Telangana', country: 'India', pincodePrefix: '500', latitude: 17.385, longitude: 78.4867 },
    { city: 'Chennai', state: 'Tamil Nadu', country: 'India', pincodePrefix: '600', latitude: 13.0827, longitude: 80.2707 },
    { city: 'Kolkata', state: 'West Bengal', country: 'India', pincodePrefix: '700', latitude: 22.5726, longitude: 88.3639 },
    { city: 'Jaipur', state: 'Rajasthan', country: 'India', pincodePrefix: '302', latitude: 26.9124, longitude: 75.7873 },
    { city: 'Ahmedabad', state: 'Gujarat', country: 'India', pincodePrefix: '380', latitude: 23.0225, longitude: 72.5714 },
  ];

  const locations = {};
  for (const loc of locationsData) {
    const saved = await prisma.location.upsert({
      where: {
        city_state_country: {
          city: loc.city,
          state: loc.state,
          country: loc.country,
        },
      },
      update: {
        pincodePrefix: loc.pincodePrefix,
        latitude: loc.latitude,
        longitude: loc.longitude,
      },
      create: loc,
    });
    locations[loc.city] = saved;
  }

  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
    if (process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
      const adminHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12);
      await prisma.user.upsert({
        where: { email: process.env.SEED_ADMIN_EMAIL.toLowerCase() },
        update: {},
        create: {
          email: process.env.SEED_ADMIN_EMAIL.toLowerCase(),
          passwordHash: adminHash,
          role: 'ADMIN',
          status: 'ACTIVE',
          isEmailVerified: true,
          profile: {
            create: {
              fullName: 'BookBridge Admin',
              accountKind: 'INDIVIDUAL',
              locationId: locations['Mumbai'].id,
              city: 'Mumbai',
            },
          },
        },
      });
      console.log('Seeded production admin account from SEED_ADMIN_EMAIL.');
    }
    console.log('Production seed completed (taxonomy & locations only; demo accounts skipped).');
    return;
  }

  const demoPasswordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD || 'BookBridge@123', 10);

  const adminUser = await prisma.user.upsert({
    where: { email: (process.env.SEED_ADMIN_EMAIL || 'admin@bookbridge.org').toLowerCase() },
    update: {},
    create: {
      email: (process.env.SEED_ADMIN_EMAIL || 'admin@bookbridge.org').toLowerCase(),
      passwordHash: demoPasswordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      isEmailVerified: true,
      profile: {
        create: {
          fullName: 'BookBridge Support',
          accountKind: 'INDIVIDUAL',
          bio: 'Official BookBridge Trust, Safety & Support team.',
          locationId: locations['Mumbai'].id,
          city: 'Mumbai',
          area: 'Andheri West',
          pincode: '400053',
          latitude: 19.1363,
          longitude: 72.8277,
        },
      },
    },
  });

  const donorUser = await prisma.user.upsert({
    where: { email: 'donor@bookbridge.org' },
    update: {
      profile: {
        update: {
          studentsHelpedCount: 0,
          booksDonatedCount: 0,
          ratingAvg: 0,
          ratingCount: 0,
        },
      },
    },
    create: {
      email: 'donor@bookbridge.org',
      passwordHash: demoPasswordHash,
      role: 'BOTH',
      status: 'ACTIVE',
      isEmailVerified: true,
      profile: {
        create: {
          fullName: 'Aarav Kulkarni',
          accountKind: 'INDIVIDUAL',
          bio: 'Software engineer sharing college engineering & exam prep books.',
          locationId: locations['Pune'].id,
          city: 'Pune',
          area: 'Kothrud',
          pincode: '411038',
          latitude: 18.5074,
          longitude: 73.8077,
          studentsHelpedCount: 0,
          booksDonatedCount: 0,
          ratingAvg: 0,
          ratingCount: 0,
        },
      },
    },
  });

  const studentUser = await prisma.user.upsert({
    where: { email: 'student@bookbridge.org' },
    update: {},
    create: {
      email: 'student@bookbridge.org',
      passwordHash: demoPasswordHash,
      role: 'RECEIVER',
      status: 'ACTIVE',
      isEmailVerified: true,
      profile: {
        create: {
          fullName: 'Ananya Deshmukh',
          accountKind: 'STUDENT',
          institutionName: 'Fergusson College',
          classOrSemester: 'B.Sc. Semester 3',
          boardOrUniversity: 'Savitribai Phule Pune University',
          bio: 'Undergraduate student preparing for science & coding coursework.',
          locationId: locations['Pune'].id,
          city: 'Pune',
          area: 'Shivajinagar',
          pincode: '411004',
          latitude: 18.5308,
          longitude: 73.8475,
        },
      },
    },
  });

  const ngoUser = await prisma.user.upsert({
    where: { email: 'ngo@bookbridge.org' },
    update: {},
    create: {
      email: 'ngo@bookbridge.org',
      passwordHash: demoPasswordHash,
      role: 'BOTH',
      status: 'ACTIVE',
      isEmailVerified: true,
      profile: {
        create: {
          fullName: 'VidyaSetu Learning Foundation',
          accountKind: 'NGO',
          ngoName: 'VidyaSetu Learning Foundation',
          ngoRegistrationNo: 'MH/2021/008421',
          ngoWebsite: 'https://vidyasetu.example.org',
          isNgoVerified: true,
          bio: 'Community library and after-school tutoring centers across Mumbai.',
          locationId: locations['Mumbai'].id,
          city: 'Mumbai',
          area: 'Dadar East',
          pincode: '400014',
          latitude: 19.0178,
          longitude: 72.8478,
        },
      },
    },
  });

  const existingNgoVerification = await prisma.ngoVerification.findFirst({
    where: { userId: ngoUser.id },
  });
  if (!existingNgoVerification) {
    await prisma.ngoVerification.create({
      data: {
        userId: ngoUser.id,
        organizationName: 'VidyaSetu Learning Foundation',
        registrationNumber: 'MH/2021/008421',
        documentUrl: 'https://res.cloudinary.com/demo/image/upload/sample.pdf',
        documentPublicId: 'seed/ngo-registration-cert',
        documentType: '80G / Society Registration Certificate',
        notes: 'Seeded verified NGO account',
        status: 'APPROVED',
        reviewedById: adminUser.id,
        reviewedAt: new Date(),
      },
    });
  }

  const expiryDate = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);

  const booksData = [
    {
      slug: 'introduction-to-algorithms-cormen-pune',
      donorId: donorUser.id,
      title: 'Introduction to Algorithms',
      author: 'Thomas H. Cormen',
      isbn: '9780262033848',
      publisher: 'MIT Press',
      edition: '3rd Edition',
      description: 'Clean hardcover copy with zero torn pages. Ideal for Semester 3-5 CS students.',
      categoryId: categories['engineering'].id,
      subjectId: subjects['data-structures-algorithms'].id,
      classOrSemester: 'Semester 3 / B.Tech',
      boardOrUniversity: 'SPPU / AICTE',
      language: 'English',
      condition: 'GOOD',
      listingType: 'SINGLE',
      quantity: 1,
      availableQuantity: 1,
      handoverMode: 'PICKUP',
      locationId: locations['Pune'].id,
      city: 'Pune',
      area: 'Kothrud',
      pincode: '411038',
      latitude: 18.5074,
      longitude: 73.8077,
      status: 'AVAILABLE',
      expiresAt: expiryDate,
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780262033848-L.jpg',
    },
    {
      slug: 'concepts-of-physics-vol-1-hc-verma',
      donorId: donorUser.id,
      title: 'Concepts of Physics (Vol. 1)',
      author: 'H.C. Verma',
      isbn: '9788177091878',
      publisher: 'Bharati Bhawan',
      edition: '2022 Reprint',
      description: 'Well-maintained JEE & Class 11 Physics conceptual reference.',
      categoryId: categories['competitive-exams'].id,
      subjectId: subjects['physics'].id,
      classOrSemester: 'Class 11 / JEE',
      boardOrUniversity: 'CBSE / JEE',
      language: 'English',
      condition: 'NEW',
      listingType: 'SINGLE',
      quantity: 2,
      availableQuantity: 2,
      handoverMode: 'ANY',
      locationId: locations['Pune'].id,
      city: 'Pune',
      area: 'Deccan Gymkhana',
      pincode: '411004',
      latitude: 18.5167,
      longitude: 73.8415,
      status: 'AVAILABLE',
      expiresAt: expiryDate,
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9788177091878-L.jpg',
    },
    {
      slug: 'clean-code-robert-martin-mumbai',
      donorId: ngoUser.id,
      title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
      author: 'Robert C. Martin',
      isbn: '9780132350884',
      publisher: 'Prentice Hall',
      edition: '1st Edition',
      description: 'Donated to our community library; available for aspiring developers.',
      categoryId: categories['engineering'].id,
      subjectId: subjects['computer-science'].id,
      classOrSemester: 'B.E. / BCA / MCA',
      boardOrUniversity: 'Mumbai University',
      language: 'English',
      condition: 'GOOD',
      listingType: 'SINGLE',
      quantity: 1,
      availableQuantity: 1,
      handoverMode: 'MEETUP',
      locationId: locations['Mumbai'].id,
      city: 'Mumbai',
      area: 'Dadar East',
      pincode: '400014',
      latitude: 19.0178,
      longitude: 72.8478,
      status: 'AVAILABLE',
      expiresAt: expiryDate,
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780132350884-L.jpg',
    },
    {
      slug: 'campbell-biology-medical-reference',
      donorId: ngoUser.id,
      title: 'Campbell Biology',
      author: 'Lisa A. Urry',
      isbn: '9780134093413',
      publisher: 'Pearson',
      edition: '11th Edition',
      description: 'Comprehensive biology textbook helpful for NEET and undergraduate life sciences.',
      categoryId: categories['medical'].id,
      subjectId: subjects['biology'].id,
      classOrSemester: 'Class 12 / NEET / B.Sc.',
      boardOrUniversity: 'NCERT / NEET',
      language: 'English',
      condition: 'GOOD',
      listingType: 'SINGLE',
      quantity: 1,
      availableQuantity: 1,
      handoverMode: 'PICKUP',
      locationId: locations['Mumbai'].id,
      city: 'Mumbai',
      area: 'Matunga',
      pincode: '400019',
      latitude: 19.0269,
      longitude: 72.8553,
      status: 'AVAILABLE',
      expiresAt: expiryDate,
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780134093413-L.jpg',
    },
    {
      slug: 'wings-of-fire-apj-abdul-kalam',
      donorId: donorUser.id,
      title: 'Wings of Fire: An Autobiography',
      author: 'A.P.J. Abdul Kalam',
      isbn: '9788173711466',
      publisher: 'Universities Press',
      edition: 'Paperback',
      description: 'Inspiring biography in great condition for high school & college readers.',
      categoryId: categories['fiction'].id,
      subjectId: subjects['english-literature'].id,
      classOrSemester: 'All Ages',
      boardOrUniversity: 'General',
      language: 'English',
      condition: 'NEW',
      listingType: 'SINGLE',
      quantity: 3,
      availableQuantity: 3,
      handoverMode: 'COURIER',
      locationId: locations['Bengaluru'].id,
      city: 'Bengaluru',
      area: 'Indiranagar',
      pincode: '560038',
      latitude: 12.9784,
      longitude: 77.6408,
      status: 'AVAILABLE',
      expiresAt: expiryDate,
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9788173711466-L.jpg',
    },
    {
      slug: 'charlottes-web-kids-reading-bundle',
      donorId: ngoUser.id,
      title: "Charlotte's Web & Early Reader Bundle",
      author: 'E.B. White',
      isbn: '9780064400558',
      publisher: 'HarperCollins',
      edition: 'Illustrated',
      description: 'Bulk set of 5 children storybooks suitable for primary school classrooms.',
      categoryId: categories['kids'].id,
      subjectId: subjects['early-reading-phonics'].id,
      classOrSemester: 'Class 3 - 6',
      boardOrUniversity: 'CBSE / State Board',
      language: 'English',
      condition: 'FAIR',
      listingType: 'BULK',
      quantity: 5,
      availableQuantity: 5,
      bulkDetails: 'Includes Charlotte’s Web, Matilda, Panchatantra Tales, and 2 picture dictionaries.',
      handoverMode: 'PICKUP',
      locationId: locations['New Delhi'].id,
      city: 'New Delhi',
      area: 'Lajpat Nagar',
      pincode: '110024',
      latitude: 28.5677,
      longitude: 77.2433,
      status: 'AVAILABLE',
      expiresAt: expiryDate,
      coverUrl: 'https://covers.openlibrary.org/b/isbn/9780064400558-L.jpg',
    },
  ];

  const createdBooks = [];
  for (const item of booksData) {
    const { coverUrl, ...bookPayload } = item;
    const savedBook = await prisma.book.upsert({
      where: { slug: bookPayload.slug },
      update: {},
      create: {
        ...bookPayload,
        images: {
          create: [
            {
              url: coverUrl,
              isPrimary: true,
              sortOrder: 0,
              source: 'OPEN_LIBRARY',
            },
          ],
        },
      },
    });
    createdBooks.push(savedBook);
  }

  const existingWanted = await prisma.wantedPost.findFirst({
    where: { requesterId: studentUser.id },
  });
  if (!existingWanted) {
    await prisma.wantedPost.create({
      data: {
        requesterId: studentUser.id,
        title: 'Operating System Concepts (Silberschatz)',
        author: 'Abraham Silberschatz',
        isbn: '9781118063330',
        categoryId: categories['engineering'].id,
        subjectId: subjects['computer-science'].id,
        classOrSemester: 'Semester 4',
        boardOrUniversity: 'SPPU',
        language: 'English',
        description: 'Looking for 9th or 10th edition for upcoming semester exams in Pune.',
        locationId: locations['Pune'].id,
        city: 'Pune',
        status: 'OPEN',
        expiresAt: expiryDate,
      },
    });
  }

  const existingSupportConv = await prisma.conversation.findFirst({
    where: {
      type: 'SUPPORT',
      participants: {
        some: { userId: studentUser.id },
      },
    },
  });

  if (!existingSupportConv) {
    await prisma.conversation.create({
      data: {
        type: 'SUPPORT',
        bookId: createdBooks[0]?.id,
        lastMessageAt: new Date(),
        lastMessagePreview: 'Welcome to BookBridge! Need help finding textbooks?',
        participants: {
          create: [
            { userId: adminUser.id, isPinned: true },
            { userId: studentUser.id, isPinned: true },
          ],
        },
        messages: {
          create: [
            {
              senderId: adminUser.id,
              messageType: 'TEXT',
              content: 'Welcome to BookBridge! Need help finding textbooks or verifying your student account?',
            },
            {
              senderId: adminUser.id,
              messageType: 'BOOK_SUGGESTION',
              content: 'Here is a popular textbook currently available near Pune:',
              suggestedBookId: createdBooks[0]?.id,
            },
          ],
        },
      },
    });
  }

  const existingNotification = await prisma.notification.findFirst({
    where: { userId: studentUser.id },
  });
  if (!existingNotification) {
    await prisma.notification.create({
      data: {
        userId: studentUser.id,
        type: 'SYSTEM',
        title: 'Welcome to BookBridge',
        body: 'Browse verified donated books near Pune or post on the Wanted board.',
        link: '/',
      },
    });
  }

  console.log('Seed completed successfully.');
  console.log('Demo accounts (password: BookBridge@123):');
  console.log(' - Admin:   admin@bookbridge.org');
  console.log(' - Donor:   donor@bookbridge.org');
  console.log(' - Student: student@bookbridge.org');
  console.log(' - NGO:     ngo@bookbridge.org');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
