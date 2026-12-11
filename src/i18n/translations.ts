import type { Language } from '../shared/types.ts';

export interface TranslationPack {
  brand: string;
  demoTag: string;
  demoBanner: string;
  nav: {
    home: string;
    catalog: string;
    countries: string;
    destinations: string;
    hotels: string;
    news: string;
    about: string;
    reviews: string;
    contact: string;
    faq: string;
    privacy: string;
    terms: string;
    deliverables: string;
    admin: string;
    bookNow: string;
    more: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaExplore: string;
    ctaCatalogCount: string;
    searchCountry: string;
    searchDestination: string;
    searchDate: string;
    searchStars: string;
    searchSubmit: string;
    allCountries: string;
    allDestinations: string;
    anyStars: string;
  };
  sections: {
    popularDestinations: string;
    popularSubtitle: string;
    allDestinationsLink: string;
    featuredTours: string;
    featuredSubtitle: string;
    specialOffers: string;
    specialOffersSubtitle: string;
    galleriesTitle: string;
    galleriesSubtitle: string;
    aboutMissionLabel: string;
    aboutApproachLabel: string;
    whyChooseTitle: string;
    whyChooseSubtitle: string;
    reviewsTitle: string;
    reviewsSubtitle: string;
    faqTitle: string;
    faqSubtitle: string;
    contactTitle: string;
    contactSubtitle: string;
    newsTitle: string;
    newsSubtitle: string;
    viewAllNews: string;
  };
  whyItems: Array<{ num: string; title: string; body: string }>;
  faqItems: Array<{ q: string; a: string }>;
  tour: {
    priceOnRequest: string;
    notVerified: string;
    verified: string;
    demoLabel: string;
    unavailable: string;
    nights: string;
    stars: string;
    departureFrom: string;
    departureDateLabel: string;
    returnDateLabel: string;
    availablePlacesLabel: string;
    facilitiesLabel: string;
    mealPlan: string;
    flightLabel: string;
    transferLabel: string;
    insuranceLabel: string;
    insuranceNotVerified: string;
    transferNotVerified: string;
    flightNotVerified: string;
    pricePerPersonLabel: string;
    priceForTwoLabel: string;
    priceValidUntilLabel: string;
    lastVerifiedAtLabel: string;
    supplierLabel: string;
    officialSite: string;
    viewDetails: string;
    bookTour: string;
    photoPendingTitle: string;
    photoPendingSub: string;
    included: string;
    excluded: string;
    locationMap: string;
    availableDates: string;
    datesNotVerified: string;
    sourcePolicy: string;
    backToCatalog: string;
    whatsappBtn: string;
    telegramBtn: string;
    callBtn: string;
  };
  catalog: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    filterCountry: string;
    filterDestination: string;
    filterStars: string;
    filterMeal: string;
    filterDuration: string;
    filterDate: string;
    filterVerification: string;
    filterMaxPrice: string;
    sortLabel: string;
    sortDefault: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    sortNewest: string;
    sortStars: string;
    all: string;
    verifiedOnly: string;
    unverifiedOnly: string;
    resetFilters: string;
    showingResults: string;
    verifiedCountLabel: string;
    emptyTitle: string;
    emptyBody: string;
    prevPage: string;
    nextPage: string;
  };
  pages: {
    countriesTitle: string;
    countriesSubtitle: string;
    countriesCountLabel: string;
    destinationsTitle: string;
    destinationsSubtitle: string;
    hotelsTitle: string;
    hotelsSubtitle: string;
    hotelsEmpty: string;
    newsTitle: string;
    newsSubtitle: string;
    newsEmpty: string;
    aboutPageTitle: string;
    aboutPageSubtitle: string;
    reviewsPageTitle: string;
    reviewsPageSubtitle: string;
    contactPageTitle: string;
    contactPageSubtitle: string;
    bookingPageTitle: string;
    bookingPageSubtitle: string;
    confirmedTitle: string;
    confirmedSubtitle: string;
    confirmedStatusLabel: string;
    confirmedBackCatalog: string;
    confirmedBackHome: string;
    privacyTitle: string;
    privacySections: Array<{ title: string; body: string }>;
    termsTitle: string;
    termsSections: Array<{ title: string; body: string }>;
  };
  booking: {
    title: string;
    subtitle: string;
    selectedTour: string;
    countryLabel: string;
    selectTourLabel: string;
    hotelLabel: string;
    customerName: string;
    customerNamePlaceholder: string;
    phoneNumber: string;
    phonePlaceholder: string;
    customerEmail: string;
    emailPlaceholder: string;
    adultsCount: string;
    childrenCount: string;
    departureDate: string;
    message: string;
    messagePlaceholder: string;
    submit: string;
    submitting: string;
    successTitle: string;
    successCode: string;
    successBody: string;
    contactTelegramBtn: string;
    callPhoneBtn: string;
    newBooking: string;
  };
  reviews: {
    emptyTitle: string;
    emptyBody: string;
    placeholderNotice: string;
    placeholderSampleAuthor: string;
    placeholderSampleRoute: string;
    placeholderSampleComment: string;
    leaveReviewBtn: string;
    bookingCodeLabel: string;
    authorLabel: string;
    ratingLabel: string;
    commentLabel: string;
    submitReview: string;
    submittedNote: string;
  };
  contact: {
    officeLabel: string;
    hoursLabel: string;
    channelsLabel: string;
    channelsNote: string;
  };
  admin: {
    title: string;
    subtitle: string;
    logout: string;
    guide: string;
    tabs: {
      tours: string;
      pricing: string;
      hotels: string;
      offers: string;
      news: string;
      bookings: string;
      destinations: string;
      reviews: string;
      media: string;
      site: string;
    };
    kpis: {
      totalTours: string;
      activeTours: string;
      unavailableTours: string;
      bookings: string;
      hotels: string;
      offers: string;
      news: string;
    };
  };
  footer: {
    tagline: string;
    rights: string;
    sitemap: string;
    robots: string;
    setupGuide: string;
    exploreHeading: string;
    legalHeading: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationPack> = {
  uz: {
    brand: 'IMPERIYA TRAVEL.UZ',
    demoTag: "SO'ROV ASOSIDA",
    demoBanner:
      "Narxlar, parvoz jadvali va o'rinlar mavjudligi rasmiy hamkorlar bilan tekshiriladi va bron so'rovida tasdiqlanadi.",
    nav: {
      home: 'Bosh sahifa',
      catalog: 'Turlar',
      countries: 'Mamlakatlar',
      destinations: "Yo'nalishlar",
      hotels: 'Mehmonxonalar',
      news: "Yangiliklar",
      about: 'Biz haqimizda',
      reviews: 'Sharhlar',
      contact: 'Aloqa',
      faq: 'FAQ',
      privacy: 'Maxfiylik siyosati',
      terms: 'Foydalanish shartlari',
      deliverables: "Qo'llanma",
      admin: 'Admin',
      bookNow: 'Bron qilish',
      more: "Bo'limlar",
    },
    hero: {
      eyebrow: "Andijon va Toshkentdan 26 ta xalqaro yo'nalish",
      title: 'Shaffof shartlar va individual sayohatlar arxitekturasi',
      subtitle:
        "364 ta alohida mehmonxona paketi, rasmiy manbalar asosida tekshiriladigan narxlar va shaxsiy konsyerj hamrohligi.",
      ctaExplore: 'Katalogni ochish',
      ctaCatalogCount: 'individual sayohat paketi',
      searchCountry: 'Mamlakat',
      searchDestination: 'Shahar / Kurort',
      searchDate: "Jo'nash sanasi",
      searchStars: 'Yulduzlar',
      searchSubmit: 'Turlarni izlash',
      allCountries: 'Barcha mamlakatlar',
      allDestinations: 'Barcha shaharlar',
      anyStars: 'Istalgan toifa',
    },
    sections: {
      popularDestinations: 'Mashhur mamlakatlar va shaharlar',
      popularSubtitle: "Barcha 26 ta davlat bo'ylab kuratorlik qilingan sayohat yo'nalishlari.",
      allDestinationsLink: "Barcha yo'nalishlarni ko'rish",
      featuredTours: 'Tanlangan tur paketlar',
      featuredSubtitle:
        "Har bir paket o'z ID raqami va mehmonxona pasportiga ega. Tasdiqlanmagan narxlar so'rov asosida aniqlanadi.",
      specialOffers: 'Maxsus takliflar',
      specialOffersSubtitle: "Mavsumiy shartlar va individual so'rovlar uchun ajratilgan paketlar.",
      galleriesTitle: 'Haqiqiy mehmonxonalar va yo‘nalishlar galereyasi',
      galleriesSubtitle:
        "Har bir mehmonxonaning tasdiqlangan suratlari administrator tomonidan faqat rasmiy manbalardan yuklanadi.",
      aboutMissionLabel: 'Bizning maqsadimiz',
      aboutApproachLabel: 'Xizmat yondashuvimiz',
      whyChooseTitle: 'Nima uchun IMPERIYA TRAVEL.UZ?',
      whyChooseSubtitle: "Biz uydirma narxlar yoki soxta aksiyalarsiz, faqat tekshiriladigan ma'lumotlar bilan ishlaymiz.",
      reviewsTitle: 'Mijozlar fikrlari',
      reviewsSubtitle: 'Faqat haqiqiy mijozlar tomonidan yuborilgan va kompaniya tomonidan tasdiqlangan sharhlar.',
      faqTitle: 'Ko‘p beriladigan savollar (FAQ)',
      faqSubtitle: "Bronlash jarayoni, narxlar shaffofligi va safar hujjatlari haqida asosiy javoblar.",
      contactTitle: 'Aloqa va tezkor bronlash',
      contactSubtitle: "Turni tanlab so'rov qoldiring yoki administratorimiz bilan Telegram va telefon orqali bog'laning.",
      newsTitle: "Yangiliklar va E'lonlar",
      newsSubtitle: "Mavsumiy reyslar, viza tartiblari va IMPERIYA TRAVEL.UZ hamkorlik yangiliklari.",
      viewAllNews: 'Barcha yangiliklar',
    },
    whyItems: [
      {
        num: '01',
        title: 'Shaffof tekshiruv standarti',
        body: "Narx, parvoz jadvali va mehmonxona suratlari faqat rasmiy hamkorlar tasdig'idan keyin e'lon qilinadi.",
      },
      {
        num: '02',
        title: '364 ta alohida paket pasporti',
        body: "Har bir tur o'z ID raqami, rasmiy mehmonxona havolasi, koordinatalari va ovqatlanish tizimiga ega.",
      },
      {
        num: '03',
        title: 'To‘g‘ridan-to‘g‘ri konsyerj aloqasi',
        body: "Viza ko'magi, aeroport transferlari va sayohat davomida tezkor Telegram hamda telefon aloqasi.",
      },
      {
        num: '04',
        title: 'Xavfsiz onlayn bron tizimi',
        body: "Har bir so'rov ma'lumotlar bazasida saqlanadi va noyob bron kodi (BK-...) beriladi.",
      },
    ],
    faqItems: [
      {
        q: "Nega ayrim turlarda «Narx so'rov asosida» deb yozilgan?",
        a: "Aviachipta tariflari va mehmonxona xonalari narxi har kuni o'zgarib turadi. Biz mijozga eski yoki taxminiy narx ko'rsatmaymiz — administrator rasmiy hamkor orqali joriy narxni tasdiqlagandan keyingina aniq summa chiqariladi.",
      },
      {
        q: "Bron so'rovi yuborilgandan keyin nima bo'ladi?",
        a: "So'rovingiz darhol bazaga saqlanadi va sizga noyob BK-... kodi beriladi. Shundan so'ng administratorimiz bilan Telegram (@Imperialtravel_Andijon) yoki telefon (+998 88 999 00 15) orqali bog'lanib, to'lov va parvoz tafsilotlarini kelishishingiz mumkin.",
      },
      {
        q: 'Saytdagi bron tugmasi avtomatik to‘lov yechadimi?',
        a: "Yo‘q. Sayt orqali hech qanday avtomatik karta yechimi amalga oshirilmaydi. To'lov va shartnoma shartlari administrator bilan shaxsiy muloqotda tasdiqlanadi.",
      },
      {
        q: 'Bolalar bilan oilaviy sayohatlarni ham hisoblash mumkinmi?',
        a: "Ha. Bron shaklida kattalar va bolalar sonini alohida ko'rsatishingiz mumkin — mutaxassisimiz oilaviy xona va bolalar uchun chegirmali chipta variantlarini hisoblab beradi.",
      },
      {
        q: 'Qaysi mehmonxonalar suratlari ko‘rsatiladi?',
        a: "Har bir tur sahifasida faqat o'sha aniq mehmonxona uchun administrator yuklagan rasmiy suratlar ko'rsatiladi. Boshqa mehmonxonalarning tasodifiy rasmlari ishlatilmaydi.",
      },
    ],
    tour: {
      priceOnRequest: "Narx so'rov asosida",
      notVerified: "So'rov asosida",
      verified: 'Tasdiqlangan',
      demoLabel: 'Individual paket',
      unavailable: 'Mavjud emas',
      nights: 'kecha',
      stars: 'yulduz',
      departureFrom: "Jo'nash",
      departureDateLabel: "Jo'nash sanasi",
      returnDateLabel: 'Qaytish sanasi',
      availablePlacesLabel: "Bo'sh joylar soni",
      facilitiesLabel: 'Mehmonxona qulayliklari',
      mealPlan: 'Ovqatlanish',
      flightLabel: 'Parvoz maʼlumoti',
      transferLabel: 'Transfer',
      insuranceLabel: 'Sug‘urta',
      insuranceNotVerified: "Safar sug'urtasi so'rov vaqtida tasdiqlanadi",
      transferNotVerified: "So'rov bo'yicha tasdiqlanadi",
      flightNotVerified: "Tasdiqlanmagan — parvoz jadvali so'rov vaqtida aniqlanadi",
      pricePerPersonLabel: '1 kishi uchun',
      priceForTwoLabel: '2 kishi uchun',
      priceValidUntilLabel: 'Narx amal qilish muddati',
      lastVerifiedAtLabel: 'Oxirgi tekshiruv',
      supplierLabel: 'Hamkor / Supplier',
      officialSite: 'Mehmonxona rasmiy sayti',
      viewDetails: 'Batafsil',
      bookTour: 'Bron qilish',
      photoPendingTitle: 'Mehmonxona surati yuklanmagan',
      photoPendingSub: 'Boshqa mehmonxona surati qo‘yilmaydi · Admin panel orqali asl surat yuklanadi',
      included: 'Xizmatlarga kiradi',
      excluded: 'Xizmatlarga kirmaydi',
      locationMap: 'Joylashuv va xarita',
      availableDates: 'Mavjud sanalar',
      datesNotVerified: "Aniq jo'nash sanalari bron so'rovi bo'yicha tasdiqlanadi",
      sourcePolicy: "Ma'lumot manbasi va shaffoflik eslatmasi",
      backToCatalog: 'Katalogga qaytish',
      whatsappBtn: 'WhatsApp orqali yozish',
      telegramBtn: 'Telegram orqali bog‘lanish',
      callBtn: 'Telefon qilish',
    },
    catalog: {
      title: '364 ta Individual Sayohat Paketlari Katalogi',
      subtitle:
        "26 ta mamlakat bo'ylab mehmonxona toifasi, ovqatlanish rejasi, davomiyligi va tasdiqlanish holati bo'yicha qidiring.",
      searchPlaceholder: 'Mehmonxona, shahar yoki Tour ID (masalan: IMP-001)...',
      filterCountry: 'Mamlakat',
      filterDestination: "Yo'nalish",
      filterStars: 'Mehmonxona yulduzi',
      filterMeal: 'Ovqatlanish rejasi',
      filterDuration: 'Davomiyligi (kecha)',
      filterDate: "Jo'nash sanasi",
      filterVerification: 'Tasdiqlash holati',
      filterMaxPrice: 'Maksimal narx (USD)',
      sortLabel: 'Saralash',
      sortDefault: 'Tavsiya etilgan',
      sortPriceAsc: 'Narx: arzondan qimmatga',
      sortPriceDesc: 'Narx: qimmatdan arzonga',
      sortNewest: 'Yangi tahrirlanganlar',
      sortStars: 'Yulduzlar: yuqoridan pastga',
      all: 'Barchasi',
      verifiedOnly: 'Faqat tasdiqlanganlar',
      unverifiedOnly: "So'rov bo'yicha",
      resetFilters: 'Filtrlarni tozalash',
      showingResults: 'Jami topildi',
      verifiedCountLabel: 'Tasdiqlangan paketlar',
      emptyTitle: "Tanlangan mezonlar bo'yicha tur topilmadi",
      emptyBody: "Filtrlarni o'zgartiring yoki barcha paketlarni ko'rish uchun tozalang.",
      prevPage: 'Oldingi',
      nextPage: 'Keyingi',
    },
    pages: {
      countriesTitle: 'Sayohat Mamlakatlari',
      countriesSubtitle: "Har bir davlat bo'yicha kuratorlik qilingan yo'nalishlar va paketlar soni.",
      countriesCountLabel: 'ta paket',
      destinationsTitle: 'Barcha Shahar va Kurortlar',
      destinationsSubtitle: "Plyaj dam olishi, shahar turlari, tog' kurortlari va ekzotik orollar.",
      hotelsTitle: 'Mehmonxonalar Katalogi',
      hotelsSubtitle:
        "Administrator nazoratidan o'tgan rasmiy mehmonxona pasportlari va kurort majmualari.",
      hotelsEmpty: "Hozircha mehmonxonalar ro'yxati bo'sh.",
      newsTitle: "Yangiliklar va Rasmiy E'lonlar",
      newsSubtitle: "Kompaniya yangiliklari, mavsumiy reyslar va rasmiy hamkorlik e'lonlari.",
      newsEmpty: "Hozircha nashr qilingan yangiliklar yo'q.",
      aboutPageTitle: 'Kompaniya Haqida — IMPERIYA TRAVEL.UZ',
      aboutPageSubtitle: "Shaffoflik, ishonchli hamkorlar va individual konsyerj yondashuvi.",
      reviewsPageTitle: 'Mijozlar Sharhlari',
      reviewsPageSubtitle: "Faqat haqiqiy bron kodi orqali yuborilgan va administrator tasdiqlagan fikrlar.",
      contactPageTitle: 'Aloqa va Maslahat Markazi',
      contactPageSubtitle: "Telegram va telefon orqali tezkor maslahat hamda individual tur hisobi.",
      bookingPageTitle: "Onlayn Bron So'rovi",
      bookingPageSubtitle: "O'zingizga ma'qul tur paketini tanlang va shaxsiy bron kodingizni oling.",
      confirmedTitle: "Bron So'rovingiz Muvaffaqiyatli Saqlandi!",
      confirmedSubtitle:
        "Ma'lumotlaringiz bazaga yozildi. To'lov va parvoz tafsilotlarini yakunlash uchun administratorimiz bilan bog'laning.",
      confirmedStatusLabel: 'Holat',
      confirmedBackCatalog: 'Boshqa turlarni ko‘rish',
      confirmedBackHome: 'Bosh sahifaga qaytish',
      privacyTitle: 'Maxfiylik Siyosati',
      privacySections: [
        {
          title: "1. Yig'iladigan ma'lumotlar",
          body: "Bron so'rovini yuborganingizda biz faqat ismingiz, telefon raqamingiz, elektron pochtangiz (ixtiyoriy), sayohat sanasi va mehmonlar sonini saqlaymiz.",
        },
        {
          title: "2. Ma'lumotlardan foydalanish maqsadi",
          body: "Ushbu ma'lumotlar faqat siz tanlagan tur paketi bo'yicha mavjudlik, aviachipta va mehmonxona xonasini kelishish uchun ishlatiladi.",
        },
        {
          title: '3. Uchinchi shaxslarga bermaslik',
          body: "Shaxsiy ma'lumotlaringiz reklama tarmoqlariga sotilmaydi va faqat bronni rasmiylashtirish uchun zarur bo'lgan rasmiy hamkorlarga taqdim etilishi mumkin.",
        },
      ],
      termsTitle: 'Foydalanish Shartlari',
      termsSections: [
        {
          title: '1. Axborot shaffofligi va individual narxlar',
          body: "Saytda «Tasdiqlangan» maqomiga ega bo'lmagan yoki «So'rov asosida» ko'rsatilgan paketlar bo'yicha yakuniy narx va joy mavjudligi administrator tomonidan rasmiy hamkor orqali aniqlanadi.",
        },
        {
          title: '2. Bron so‘rovi majburiyati',
          body: "Onlayn shakl orqali yuborilgan so'rov oldindan ariza hisoblanadi. Sayt avtomatik karta yechimini amalga oshirmaydi.",
        },
        {
          title: '3. Shartnoma va to‘lov',
          body: "Yakuniy xizmatlar ro'yxati, aviachipta va sug'urta shartlari rasmiy turizm shartnomasi asosida rasmiylashtiriladi.",
        },
      ],
    },
    booking: {
      title: "Tur bron qilish so'rovi",
      subtitle: "Ma'lumotlaringizni qoldiring — administratorimiz Telegram yoki telefon orqali bog'lanib tafsilotlarni tasdiqlaydi.",
      selectedTour: 'Tanlangan paket',
      countryLabel: 'Mamlakat',
      selectTourLabel: 'Tur va mehmonxona',
      hotelLabel: 'Mehmonxona',
      customerName: 'F.I.Sh. (Ism va familiya)',
      customerNamePlaceholder: 'Masalan: Sardorbek Karimov',
      phoneNumber: 'Telefon raqami',
      phonePlaceholder: '+998 88 999 00 15',
      customerEmail: 'Elektron pochta (Email)',
      emailPlaceholder: 'ism@example.com',
      adultsCount: 'Kattalar soni',
      childrenCount: 'Bolalar soni',
      departureDate: "Jo'nash sanasi",
      message: "Qo'shimcha xabar",
      messagePlaceholder: 'Xona toifasi, bolalar yoshi yoki parvoz istaklaringiz...',
      submit: 'Bron qilish',
      submitting: 'Yuborilmoqda...',
      successTitle: "Bron so'rovingiz qabul qilindi",
      successCode: 'Bron kodingiz',
      successBody:
        '“Bron so‘rovingiz qabul qilindi! To‘lov va sayohat tafsilotlarini kelishish uchun administratorimiz bilan Telegram orqali bog‘laning.”',
      contactTelegramBtn: 'Telegram orqali bog‘lanish',
      callPhoneBtn: 'Telefon qilish',
      newBooking: "Yana so'rov yuborish",
    },
    reviews: {
      emptyTitle: 'Tasdiqlangan mijozlar sharhlari hali qo‘shilmagan',
      emptyBody:
        "Biz sun'iy yoki o'ylab topilgan sharhlarni joylashtirmaymiz. Faqat kompaniya tomonidan tekshirilgan haqiqiy mijoz fikrlari admin panel orqali e'lon qilinadi.",
      placeholderNotice: 'Namuna ko‘rinishi (haqiqiy sharh emas — admin paneldan real mijoz sharhlarini qo‘shing)',
      placeholderSampleAuthor: 'Mijoz ismi (Namuna)',
      placeholderSampleRoute: 'Yo‘nalish va mehmonxona namunasi',
      placeholderSampleComment:
        "Bu yerda administrator tasdiqlagan haqiqiy mijoz fikri ko'rinadi: parvoz, transfer va mehmonxona xizmati haqidagi real tajriba.",
      leaveReviewBtn: 'Bron kodi orqali sharh qoldirish',
      bookingCodeLabel: 'Bron kodi (BK-...)',
      authorLabel: 'Ismingiz',
      ratingLabel: 'Baho (1–5)',
      commentLabel: 'Sayohat haqidagi fikringiz',
      submitReview: 'Sharhni yuborish',
      submittedNote: "Sharhingiz qabul qilindi va administrator tasdig'idan so'ng sahifada ko'rinadi.",
    },
    contact: {
      officeLabel: 'Xizmat hududi va ofis',
      hoursLabel: 'Ish vaqti',
      channelsLabel: 'Tezkor aloqa kanallari',
      channelsNote: "Bron so'rovini yuborganingizdan so'ng Telegram yoki telefon orqali bevosita bog'lanishingiz mumkin.",
    },
    admin: {
      title: 'IMPERIYA TRAVEL.UZ — Admin Dashboard',
      subtitle: "Turlar, mehmonxonalar, takliflar, media kutubxona, tasdiqlangan narxlar va bronlarni jonli boshqarish",
      logout: 'Chiqish',
      guide: "Qo'llanma",
      tabs: {
        tours: 'Turlar',
        pricing: 'Narxlar va Tekshiruv',
        hotels: 'Mehmonxonalar',
        offers: 'Maxsus Takliflar',
        news: "Yangiliklar va E'lonlar",
        bookings: 'Bronlar',
        destinations: "Yo'nalishlar",
        reviews: 'Sharhlar',
        media: 'Media Kutubxona',
        site: 'Sayt, SEO va Xavfsizlik',
      },
      kpis: {
        totalTours: 'Jami turlar',
        activeTours: 'Faol turlar',
        unavailableTours: 'Yopiq / Qoralama',
        bookings: "Bron so'rovlari",
        hotels: 'Mehmonxonalar',
        offers: 'Faol takliflar',
        news: 'Yangiliklar',
      },
    },
    footer: {
      tagline: 'Premium xalqaro sayohatlar va shaffof bron qilish platformasi.',
      rights: 'IMPERIYA TRAVEL.UZ. Barcha huquqlar himoyalangan.',
      sitemap: 'Sitemap XML',
      robots: 'Robots.txt',
      setupGuide: 'Tizim va SEO hujjatlari',
      exploreHeading: 'Sayt xaritasi',
      legalHeading: 'Hujjatlar va Yordam',
    },
  },
  ru: {
    brand: 'IMPERIYA TRAVEL.UZ',
    demoTag: 'ПО ЗАПРОСУ',
    demoBanner:
      'Точные тарифы, расписание перелётов и наличие номеров подтверждаются нашим менеджером при оформлении запроса.',
    nav: {
      home: 'Главная',
      catalog: 'Туры',
      countries: 'Страны',
      destinations: 'Направления',
      hotels: 'Отели',
      news: 'Новости',
      about: 'О нас',
      reviews: 'Отзывы',
      contact: 'Контакты',
      faq: 'FAQ',
      privacy: 'Конфиденциальность',
      terms: 'Условия',
      deliverables: 'Документация',
      admin: 'Админ',
      bookNow: 'Забронировать',
      more: 'Разделы',
    },
    hero: {
      eyebrow: '26 международных направлений из Андижана и Ташкента',
      title: 'Архитектура премиальных путешествий с прозрачными условиями',
      subtitle:
        'Каталог из 364 индивидуальных турпакетов, проверяемые данные отелей и персональное сопровождение.',
      ctaExplore: 'Открыть каталог',
      ctaCatalogCount: 'индивидуальных турпакетов',
      searchCountry: 'Страна',
      searchDestination: 'Город / Курорт',
      searchDate: 'Дата вылета',
      searchStars: 'Звёзды отеля',
      searchSubmit: 'Найти туры',
      allCountries: 'Все страны',
      allDestinations: 'Все города',
      anyStars: 'Любая категория',
    },
    sections: {
      popularDestinations: 'Популярные страны и города',
      popularSubtitle: 'Кураторские маршруты по 26 странам мира.',
      allDestinationsLink: 'Смотреть все направления',
      featuredTours: 'Избранные турпакеты',
      featuredSubtitle:
        'Каждый пакет имеет уникальный ID и паспорт отеля. Неподтверждённые тарифы отмечены «Цена по запросу».',
      specialOffers: 'Специальные предложения',
      specialOffersSubtitle: 'Выделенные пакеты для сезонного бронирования по официальному запросу.',
      galleriesTitle: 'Галерея реальных отелей и направлений',
      galleriesSubtitle:
        'Все фотографии отелей загружаются администратором только из официальных и проверенных источников.',
      aboutMissionLabel: 'Наша миссия',
      aboutApproachLabel: 'Подход к сервису',
      whyChooseTitle: 'Почему выбирают IMPERIYA TRAVEL.UZ',
      whyChooseSubtitle: 'Никаких вымышленных тарифов или случайных фотографий — только подтверждённые данные.',
      reviewsTitle: 'Отзывы клиентов',
      reviewsSubtitle: 'Публикуются только реальные отзывы клиентов, проверенные и одобренные компанией.',
      faqTitle: 'Частые вопросы (FAQ)',
      faqSubtitle: 'Прозрачные ответы о тарифах, заявках на бронирование и сопровождении.',
      contactTitle: 'Контакты и быстрое бронирование',
      contactSubtitle: 'Оставьте заявку или свяжитесь с администратором напрямую через Telegram или по телефону.',
      newsTitle: 'Новости и объявления',
      newsSubtitle: 'Сезонные рейсы, визовые обновления и важные объявления IMPERIYA TRAVEL.UZ.',
      viewAllNews: 'Все новости',
    },
    whyItems: [
      {
        num: '01',
        title: 'Стандарт честной верификации',
        body: 'Цены, расписание перелётов и фото отелей публикуются только после проверки официального партнёра.',
      },
      {
        num: '02',
        title: 'Паспорт каждого из 364 туров',
        body: 'Уникальный код, официальный сайт отеля, координаты на карте и точный тип питания.',
      },
      {
        num: '03',
        title: 'Прямой консьерж-сервис',
        body: 'Визовые консультации, трансферы и оперативная связь в Telegram и по телефону.',
      },
      {
        num: '04',
        title: 'Фиксация каждой заявки',
        body: 'Заявка сохраняется в базе данных с выдачей уникального кода бронирования BK-...',
      },
    ],
    faqItems: [
      {
        q: 'Почему на некоторых турах указано «Цена по запросу»?',
        a: 'Авиатарифы и стоимость номеров обновляются ежедневно. Мы не показываем устаревшие цены — точная сумма появляется после официального подтверждения администратором.',
      },
      {
        q: 'Что происходит после отправки формы бронирования?',
        a: 'Ваша заявка сохраняется в системе с кодом BK-... После этого свяжитесь с нашим администратором в Telegram (@Imperialtravel_Andijon) или по телефону (+998 88 999 00 15) для согласования оплаты и деталей.',
      },
      {
        q: 'Списывает ли сайт деньги автоматически?',
        a: 'Нет. Сайт не проводит автоматических списаний — оплата и договорные условия согласовываются лично с администратором.',
      },
      {
        q: 'Можно ли рассчитать тур с детьми?',
        a: 'Да. В форме бронирования отдельно указывается число взрослых и детей для точного подбора размещения и перелёта.',
      },
      {
        q: 'Какие фотографии отелей используются на сайте?',
        a: 'Для каждого тура загружаются снимки именно этого отеля. Стоковые или чужие фотографии других гостиниц не используются.',
      },
    ],
    tour: {
      priceOnRequest: 'Цена по запросу',
      notVerified: 'По запросу',
      verified: 'Подтверждено',
      demoLabel: 'Индивидуально',
      unavailable: 'Недоступно',
      nights: 'ночей',
      stars: 'звёзд',
      departureFrom: 'Вылет',
      departureDateLabel: 'Дата вылета',
      returnDateLabel: 'Дата возвращения',
      availablePlacesLabel: 'Свободные места',
      facilitiesLabel: 'Удобства отеля',
      mealPlan: 'Питание',
      flightLabel: 'Перелёт',
      transferLabel: 'Трансфер',
      insuranceLabel: 'Страховка',
      insuranceNotVerified: 'Туристическая страховка подтверждается при бронировании',
      transferNotVerified: 'Подтверждается при бронировании',
      flightNotVerified: 'Не подтверждено — расписание рейсов уточняется при бронировании',
      pricePerPersonLabel: 'За 1 туриста',
      priceForTwoLabel: 'За 2 туристов',
      priceValidUntilLabel: 'Цена действительна до',
      lastVerifiedAtLabel: 'Дата проверки',
      supplierLabel: 'Поставщик',
      officialSite: 'Официальный сайт отеля',
      viewDetails: 'Подробнее',
      bookTour: 'Забронировать',
      photoPendingTitle: 'Фото отеля ожидает загрузки',
      photoPendingSub: 'Чужие фото не используются · Администратор загружает оригинальные снимки отеля',
      included: 'Включено в пакет',
      excluded: 'Не включено',
      locationMap: 'Расположение и карта',
      availableDates: 'Доступные даты',
      datesNotVerified: 'Точные даты вылета подтверждаются по запросу',
      sourcePolicy: 'Источник данных и прозрачность',
      backToCatalog: 'Вернуться в каталог',
      whatsappBtn: 'Написать в WhatsApp',
      telegramBtn: 'Связаться в Telegram',
      callBtn: 'Позвонить',
    },
    catalog: {
      title: 'Каталог из 364 индивидуальных турпакетов',
      subtitle: 'Фильтрация по 26 странам, курорту, звёздности отеля, питанию, длительности и статусу проверки.',
      searchPlaceholder: 'Отель, город или ID тура (например: IMP-001)...',
      filterCountry: 'Страна',
      filterDestination: 'Направление',
      filterStars: 'Звёзды',
      filterMeal: 'Питание',
      filterDuration: 'Ночей',
      filterDate: 'Дата вылета',
      filterVerification: 'Статус проверки',
      filterMaxPrice: 'Макс. цена (USD)',
      sortLabel: 'Сортировка',
      sortDefault: 'Рекомендуемые',
      sortPriceAsc: 'Цена: по возрастанию',
      sortPriceDesc: 'Цена: по убыванию',
      sortNewest: 'Недавно обновлённые',
      sortStars: 'Звёзды: сначала 5★',
      all: 'Все',
      verifiedOnly: 'Только подтверждённые',
      unverifiedOnly: 'По запросу',
      resetFilters: 'Сбросить фильтры',
      showingResults: 'Найдено пакетов',
      verifiedCountLabel: 'Подтверждено в базе',
      emptyTitle: 'По выбранным параметрам туры не найдены',
      emptyBody: 'Измените параметры фильтрации или сбросьте фильтры.',
      prevPage: 'Назад',
      nextPage: 'Далее',
    },
    pages: {
      countriesTitle: 'Страны путешествий',
      countriesSubtitle: 'Кураторские направления и количество доступных турпакетов по странам.',
      countriesCountLabel: 'пакетов',
      destinationsTitle: 'Все города и курорты',
      destinationsSubtitle: 'Пляжные курорты, мегаполисы, горные шале и островные направления.',
      hotelsTitle: 'Каталог отелей',
      hotelsSubtitle: 'Паспорта отелей и курортных комплексов под управлением администратора.',
      hotelsEmpty: 'Список отелей пока пуст.',
      newsTitle: 'Новости и официальные объявления',
      newsSubtitle: 'Обновления компании, сезонные программы и официальные уведомления.',
      newsEmpty: 'Опубликованных новостей пока нет.',
      aboutPageTitle: 'О компании IMPERIYA TRAVEL.UZ',
      aboutPageSubtitle: 'Прозрачность тарифов, проверенные партнёры и персональное сопровождение.',
      reviewsPageTitle: 'Отзывы клиентов',
      reviewsPageSubtitle: 'Только реальные отзывы путешественников с подтверждённым кодом бронирования.',
      contactPageTitle: 'Контакты и консультация',
      contactPageSubtitle: 'Прямая связь с нашим специалистом в Telegram и по телефону.',
      bookingPageTitle: 'Онлайн-заявка на бронирование',
      bookingPageSubtitle: 'Выберите направление и получите персональный код заявки BK-...',
      confirmedTitle: 'Заявка на бронирование сохранена!',
      confirmedSubtitle:
        'Ваши данные записаны в базу. Свяжитесь с администратором для согласования перелёта и оплаты.',
      confirmedStatusLabel: 'Статус',
      confirmedBackCatalog: 'Смотреть другие туры',
      confirmedBackHome: 'На главную',
      privacyTitle: 'Политика конфиденциальности',
      privacySections: [
        {
          title: '1. Собираемые данные',
          body: 'При оформлении заявки мы сохраняем имя, номер телефона, email (по желанию), дату вылета и количество туристов.',
        },
        {
          title: '2. Цель обработки',
          body: 'Данные используются исключительно для подтверждения наличия мест в отеле и перелёта по выбранному вами туру.',
        },
        {
          title: '3. Защита данных',
          body: 'Мы не передаём контакты рекламным сервисам и предоставляем информацию только официальным партнёрам для оформления тура.',
        },
      ],
      termsTitle: 'Условия использования',
      termsSections: [
        {
          title: '1. Прозрачность тарифов и запросы',
          body: 'Пакеты со статусом «Цена по запросу» требуют подтверждения актуального тарифа и наличия мест администратором у официального партнёра.',
        },
        {
          title: '2. Отправка заявки',
          body: 'Отправка формы бронирования не является автоматическим списанием средств и оформляется через личную консультацию.',
        },
        {
          title: '3. Договор и оплата',
          body: 'Условия перелёта, трансфера и страховки фиксируются в официальном договоре на туристическое обслуживание.',
        },
      ],
    },
    booking: {
      title: 'Заявка на бронирование тура',
      subtitle: 'Оставьте заявку — затем свяжитесь с администратором в Telegram или по телефону для подтверждения.',
      selectedTour: 'Выбранный тур',
      countryLabel: 'Страна',
      selectTourLabel: 'Тур и отель',
      hotelLabel: 'Отель',
      customerName: 'ФИО',
      customerNamePlaceholder: 'Например: Сардорбек Каримов',
      phoneNumber: 'Номер телефона',
      phonePlaceholder: '+998 88 999 00 15',
      customerEmail: 'Электронная почта (Email)',
      emailPlaceholder: 'name@example.com',
      adultsCount: 'Взрослые',
      childrenCount: 'Дети',
      departureDate: 'Дата вылета',
      message: 'Дополнительное сообщение',
      messagePlaceholder: 'Категория номера, возраст детей, пожелания по перелёту...',
      submit: 'Забронировать',
      submitting: 'Отправка...',
      successTitle: 'Запрос на бронирование принят',
      successCode: 'Код бронирования',
      successBody:
        '«Ваш запрос на бронирование принят! Для согласования оплаты и деталей поездки свяжитесь с нашим администратором через Telegram.»',
      contactTelegramBtn: 'Связаться в Telegram',
      callPhoneBtn: 'Позвонить',
      newBooking: 'Создать новую заявку',
    },
    reviews: {
      emptyTitle: 'Одобренные отзывы клиентов пока не добавлены',
      emptyBody:
        'Мы не публикуем вымышленные отзывы. Здесь отображаются только реальные отзывы клиентов, добавленные или подтверждённые администратором.',
      placeholderNotice: 'Пример макета (не реальный отзыв — добавляйте проверенные отзывы через админ-панель)',
      placeholderSampleAuthor: 'Имя клиента (Пример)',
      placeholderSampleRoute: 'Пример направления и отеля',
      placeholderSampleComment:
        'Здесь будет отображаться реальный отзыв путешественника после подтверждения администратором.',
      leaveReviewBtn: 'Оставить отзыв по коду брони',
      bookingCodeLabel: 'Код бронирования (BK-...)',
      authorLabel: 'Ваше имя',
      ratingLabel: 'Оценка (1–5)',
      commentLabel: 'Ваш отзыв о поездке',
      submitReview: 'Отправить отзыв',
      submittedNote: 'Отзыв отправлен на модерацию администратору.',
    },
    contact: {
      officeLabel: 'Офис и консьерж-сервис',
      hoursLabel: 'График работы',
      channelsLabel: 'Каналы связи',
      channelsNote: 'После отправки заявки свяжитесь с нами в Telegram или по телефону для финализации деталей.',
    },
    admin: {
      title: 'IMPERIYA TRAVEL.UZ — Админ-панель',
      subtitle: 'Управление турами, отелями, акциями, медиатекой, тарифами и заявками с синхронизацией в реальном времени',
      logout: 'Выйти',
      guide: 'Инструкция',
      tabs: {
        tours: 'Туры',
        pricing: 'Цены и Проверка',
        hotels: 'Отели',
        offers: 'Спецпредложения',
        news: 'Новости и объявления',
        bookings: 'Заявки',
        destinations: 'Направления',
        reviews: 'Отзывы',
        media: 'Медиатека',
        site: 'Сайт, SEO и Пароль',
      },
      kpis: {
        totalTours: 'Всего туров',
        activeTours: 'Активные туры',
        unavailableTours: 'Скрытые / Черновики',
        bookings: 'Заявки на бронь',
        hotels: 'Отели',
        offers: 'Акции',
        news: 'Новости',
      },
    },
    footer: {
      tagline: 'Премиальная платформа бронирования туров с прозрачными данными.',
      rights: 'IMPERIYA TRAVEL.UZ. Все права защищены.',
      sitemap: 'Sitemap XML',
      robots: 'Robots.txt',
      setupGuide: 'Документация и SEO',
      exploreHeading: 'Навигация',
      legalHeading: 'Документы и Помощь',
    },
  },
  en: {
    brand: 'IMPERIYA TRAVEL.UZ',
    demoTag: 'ON REQUEST',
    demoBanner:
      'Live rates, flight allocations, and room availability are verified directly by our travel desk upon inquiry.',
    nav: {
      home: 'Home',
      catalog: 'Tours',
      countries: 'Countries',
      destinations: 'Destinations',
      hotels: 'Hotels',
      news: 'News',
      about: 'About',
      reviews: 'Reviews',
      contact: 'Contact',
      faq: 'FAQ',
      privacy: 'Privacy Policy',
      terms: 'Terms & Conditions',
      deliverables: 'Setup & Export',
      admin: 'Admin',
      bookNow: 'Book Now',
      more: 'Explore',
    },
    hero: {
      eyebrow: '26 international destinations from Uzbekistan',
      title: 'Bespoke luxury travel built on verified transparency',
      subtitle:
        'A 364-package individual tour architecture with strict data honesty, official hotel links, and concierge booking.',
      ctaExplore: 'Browse Catalog',
      ctaCatalogCount: 'individual tour packages',
      searchCountry: 'Country',
      searchDestination: 'City / Resort',
      searchDate: 'Departure date',
      searchStars: 'Hotel stars',
      searchSubmit: 'Search Tours',
      allCountries: 'All countries',
      allDestinations: 'All destinations',
      anyStars: 'Any rating',
    },
    sections: {
      popularDestinations: 'Popular Countries & Cities',
      popularSubtitle: 'Curated destinations spanning 26 countries across the Gulf, Mediterranean, Europe, and Asia.',
      allDestinationsLink: 'Explore all destinations',
      featuredTours: 'Featured Tour Packages',
      featuredSubtitle:
        'Every tour carries a unique ID and hotel record. Unverified rates are explicitly labeled Price on request.',
      specialOffers: 'Special Offers',
      specialOffersSubtitle: 'Dedicated seasonal slots verified individually with official hospitality partners.',
      galleriesTitle: 'Authentic Hotel & Destination Galleries',
      galleriesSubtitle:
        'Verified hotel photography uploaded directly by our administrators for each exact property.',
      aboutMissionLabel: 'Our Mission',
      aboutApproachLabel: 'Service Approach',
      whyChooseTitle: 'Why Choose IMPERIYA TRAVEL.UZ',
      whyChooseSubtitle: 'Zero fabricated prices, zero stock hotel clones, and zero fake reviews.',
      reviewsTitle: 'Customer Feedback',
      reviewsSubtitle: 'Only genuine client testimonials verified or published by our concierge team appear here.',
      faqTitle: 'Frequently Asked Questions',
      faqSubtitle: 'Clear answers about transparent pricing, booking steps, and concierge communication.',
      contactTitle: 'Contact & Instant Booking',
      contactSubtitle: 'Submit your booking inquiry or message our administrator directly via Telegram or phone.',
      newsTitle: 'News & Announcements',
      newsSubtitle: 'Seasonal airline schedules, travel updates, and official announcements from IMPERIYA TRAVEL.UZ.',
      viewAllNews: 'View all news',
    },
    whyItems: [
      {
        num: '01',
        title: 'Strict Verification Policy',
        body: 'Rates, flight timetables, and hotel imagery are published only after direct partner verification.',
      },
      {
        num: '02',
        title: '364 Individual Package Records',
        body: 'Each tour has its own Tour ID, official hotel domain, coordinates, and meal plan.',
      },
      {
        num: '03',
        title: 'Direct Concierge Coordination',
        body: 'Visa support, private airport transfers, and direct Telegram & phone communication.',
      },
      {
        num: '04',
        title: 'Persistent Booking Tracking',
        body: 'Every request is recorded in the database with an instant BK-... reference code.',
      },
    ],
    faqItems: [
      {
        q: 'Why do some tours show "Price on request"?',
        a: 'Airfare and hotel room rates change dynamically. Rather than showing outdated estimates, our administrator confirms live partner rates and updates verified tours directly.',
      },
      {
        q: 'What happens after I submit a booking request?',
        a: 'Your inquiry is saved with a unique BK-... reference code. You can immediately connect with our administrator on Telegram (@Imperialtravel_Andijon) or call +998 88 999 00 15 to arrange payment and itinerary details.',
      },
      {
        q: 'Does the booking button charge my card automatically?',
        a: 'No. We never process automatic card charges or fake instant confirmations—final payment and agreements are arranged personally with our specialist.',
      },
      {
        q: 'Can I specify both adults and children in my booking?',
        a: 'Yes. Our booking form captures adults and children counts separately so our team prepares accurate family room and flight quotes.',
      },
      {
        q: 'Are hotel images guaranteed to match the listed property?',
        a: 'Yes. Unrelated stock hotel images are never substituted; galleries remain clearly labeled until authentic photos for that property are uploaded.',
      },
    ],
    tour: {
      priceOnRequest: 'Price on request',
      notVerified: 'On request',
      verified: 'Verified',
      demoLabel: 'Bespoke package',
      unavailable: 'Unavailable',
      nights: 'nights',
      stars: 'stars',
      departureFrom: 'Departure',
      departureDateLabel: 'Departure date',
      returnDateLabel: 'Return date',
      availablePlacesLabel: 'Available places',
      facilitiesLabel: 'Hotel Facilities',
      mealPlan: 'Meal plan',
      flightLabel: 'Flight & transfer',
      transferLabel: 'Transfer',
      insuranceLabel: 'Travel Insurance',
      insuranceNotVerified: 'Travel insurance terms are confirmed upon booking inquiry',
      transferNotVerified: 'Confirmed upon inquiry',
      flightNotVerified: 'Not verified — flight schedule confirmed upon booking inquiry',
      pricePerPersonLabel: 'Per person',
      priceForTwoLabel: 'For two travelers',
      priceValidUntilLabel: 'Price valid until',
      lastVerifiedAtLabel: 'Last verified',
      supplierLabel: 'Supplier',
      officialSite: 'Official hotel website',
      viewDetails: 'View Details',
      bookTour: 'Request Booking',
      photoPendingTitle: 'Authentic hotel photo pending',
      photoPendingSub: 'No unrelated photos used · Admin uploads verified imagery for this exact hotel',
      included: 'Included Services',
      excluded: 'Excluded Services',
      locationMap: 'Location & Map',
      availableDates: 'Available Dates',
      datesNotVerified: 'Live departure dates are confirmed on request',
      sourcePolicy: 'Data Source & Transparency Note',
      backToCatalog: 'Back to catalog',
      whatsappBtn: 'Message on WhatsApp',
      telegramBtn: 'Contact via Telegram',
      callBtn: 'Call Us',
    },
    catalog: {
      title: '364 Individual Tour Packages Catalog',
      subtitle: 'Filter across 26 countries by destination, hotel rating, meal plan, duration, and verification status.',
      searchPlaceholder: 'Search hotel, destination, or Tour ID (e.g. IMP-001)...',
      filterCountry: 'Country',
      filterDestination: 'Destination',
      filterStars: 'Hotel Stars',
      filterMeal: 'Meal Plan',
      filterDuration: 'Duration (nights)',
      filterDate: 'Departure Date',
      filterVerification: 'Verification',
      filterMaxPrice: 'Max Price (USD)',
      sortLabel: 'Sort by',
      sortDefault: 'Recommended',
      sortPriceAsc: 'Price: Low to High',
      sortPriceDesc: 'Price: High to Low',
      sortNewest: 'Recently Updated',
      sortStars: 'Stars: Highest First',
      all: 'All',
      verifiedOnly: 'Verified Only',
      unverifiedOnly: 'On Request',
      resetFilters: 'Reset Filters',
      showingResults: 'Matching packages',
      verifiedCountLabel: 'Verified in database',
      emptyTitle: 'No tours match these filters',
      emptyBody: 'Adjust your criteria or reset filters to browse all packages.',
      prevPage: 'Previous',
      nextPage: 'Next',
    },
    pages: {
      countriesTitle: 'Travel Countries',
      countriesSubtitle: 'Browse curated destination countries and package availability across 26 markets.',
      countriesCountLabel: 'packages',
      destinationsTitle: 'All Cities & Resorts',
      destinationsSubtitle: 'Beachfront resorts, metropolitan luxury hotels, mountain retreats, and island atolls.',
      hotelsTitle: 'Hotels Directory',
      hotelsSubtitle: 'Official hospitality properties and resort profiles curated by our concierge team.',
      hotelsEmpty: 'No hotels available yet.',
      newsTitle: 'News & Announcements',
      newsSubtitle: 'Company bulletins, seasonal flight programs, and official travel advisories.',
      newsEmpty: 'No published news articles yet.',
      aboutPageTitle: 'About IMPERIYA TRAVEL.UZ',
      aboutPageSubtitle: 'Verified travel architecture, transparent rates, and dedicated concierge service.',
      reviewsPageTitle: 'Verified Traveler Reviews',
      reviewsPageSubtitle: 'Only genuine client feedback linked to verified bookings or approved by our concierge appears here.',
      contactPageTitle: 'Contact & Travel Desk',
      contactPageSubtitle: 'Connect with our concierge via Telegram or phone for custom quotes and trip coordination.',
      bookingPageTitle: 'Online Tour Booking Request',
      bookingPageSubtitle: 'Choose your preferred package and receive an instant BK-... reference code.',
      confirmedTitle: 'Your Booking Request Is Saved!',
      confirmedSubtitle:
        'Your request is safely recorded. Connect with our specialist on Telegram or phone to confirm flight times and payment.',
      confirmedStatusLabel: 'Status',
      confirmedBackCatalog: 'Browse More Tours',
      confirmedBackHome: 'Return Home',
      privacyTitle: 'Privacy Policy',
      privacySections: [
        {
          title: '1. Information We Collect',
          body: 'When you submit a booking request, we collect your name, phone number, optional email, preferred departure date, and guest count.',
        },
        {
          title: '2. How We Use Your Information',
          body: 'Your contact details are used solely to verify live hotel availability, flight allocations, and travel contract arrangements for your inquiry.',
        },
        {
          title: '3. Data Confidentiality',
          body: 'We do not sell personal data to third-party advertisers. Information is shared only with hospitality or airline partners strictly required to fulfill your booking.',
        },
      ],
      termsTitle: 'Terms & Conditions',
      termsSections: [
        {
          title: '1. Pricing Transparency & Bespoke Listings',
          body: 'Packages labeled "Price on request" represent structured catalog entries whose final live tariffs are confirmed individually by an administrator.',
        },
        {
          title: '2. Booking Inquiries',
          body: 'Submitting an online request creates a non-binding inquiry reference (BK-...). No automatic card charges occur on this website.',
        },
        {
          title: '3. Travel Contracts & Insurance',
          body: 'Final airline schedules, transfers, and medical/travel insurance coverage are detailed in your official travel agreement.',
        },
      ],
    },
    booking: {
      title: 'Request a Tour Booking',
      subtitle: 'Submit your details — then connect with our administrator via Telegram or phone to confirm arrangements.',
      selectedTour: 'Selected tour',
      countryLabel: 'Country',
      selectTourLabel: 'Tour & Hotel',
      hotelLabel: 'Hotel',
      customerName: 'Full Name',
      customerNamePlaceholder: 'e.g. Sardorbek Karimov',
      phoneNumber: 'Phone Number',
      phonePlaceholder: '+998 88 999 00 15',
      customerEmail: 'Email Address',
      emailPlaceholder: 'name@example.com',
      adultsCount: 'Adults',
      childrenCount: 'Children',
      departureDate: 'Departure Date',
      message: 'Additional Message',
      messagePlaceholder: 'Room category, children ages, or flight preferences...',
      submit: 'Submit Booking Request',
      submitting: 'Submitting...',
      successTitle: 'Booking Request Received',
      successCode: 'Booking Reference',
      successBody:
        '"Your booking request has been received! Please contact our administrator via Telegram to finalize payment and travel details."',
      contactTelegramBtn: 'Contact via Telegram',
      callPhoneBtn: 'Call Us',
      newBooking: 'Submit another request',
    },
    reviews: {
      emptyTitle: 'No verified customer reviews published yet',
      emptyBody:
        'We never invent testimonials. Only genuine reviews approved or added by an administrator appear here.',
      placeholderNotice: 'Example layout only (not a real customer review — add verified reviews via Admin)',
      placeholderSampleAuthor: 'Client Name (Example)',
      placeholderSampleRoute: 'Sample Destination & Hotel',
      placeholderSampleComment:
        'Verified feedback from an actual traveler will appear here once published by an administrator.',
      leaveReviewBtn: 'Submit review with booking code',
      bookingCodeLabel: 'Booking Code (BK-...)',
      authorLabel: 'Your Name',
      ratingLabel: 'Rating (1–5)',
      commentLabel: 'Your Travel Review',
      submitReview: 'Submit Review',
      submittedNote: 'Thank you — your review is queued for administrator verification.',
    },
    contact: {
      officeLabel: 'Concierge Location',
      hoursLabel: 'Working Hours',
      channelsLabel: 'Direct Channels',
      channelsNote: 'After submitting a booking inquiry, reach our administrator directly via Telegram or phone.',
    },
    admin: {
      title: 'IMPERIYA TRAVEL.UZ — Admin Dashboard',
      subtitle: 'Live database control for tours, hotels, offers, media library, verified pricing, and bookings',
      logout: 'Sign out',
      guide: 'Setup Guide',
      tabs: {
        tours: 'Tours',
        pricing: 'Pricing & Verification',
        hotels: 'Hotels',
        offers: 'Offers',
        news: 'News & Notices',
        bookings: 'Bookings',
        destinations: 'Destinations',
        reviews: 'Reviews',
        media: 'Media Library',
        site: 'Site, SEO & Security',
      },
      kpis: {
        totalTours: 'Total Tours',
        activeTours: 'Active Tours',
        unavailableTours: 'Closed / Draft',
        bookings: 'Booking Requests',
        hotels: 'Hotels',
        offers: 'Published Offers',
        news: 'News Articles',
      },
    },
    footer: {
      tagline: 'Luxury international travel booking with verified transparency.',
      rights: 'IMPERIYA TRAVEL.UZ. All rights reserved.',
      sitemap: 'Sitemap XML',
      robots: 'Robots.txt',
      setupGuide: 'Setup & SEO Docs',
      exploreHeading: 'Explore',
      legalHeading: 'Legal & Help',
    },
  },
};
