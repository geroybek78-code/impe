import type {
  CatalogFilters,
  Destination,
  Hotel,
  MealPlan,
  NewsItem,
  Offer,
  PaginatedToursResponse,
  Tour,
} from './types.ts';
import { filterToursList, slugifyTour } from './validation.ts';

export interface DestinationSeedSpec {
  id: string;
  country: string;
  city: string;
  region: string;
  category: string;
  latitude: number;
  longitude: number;
  coverImageUrl: string | null;
  isPopular: boolean;
  descriptionUz: string;
  descriptionRu: string;
  descriptionEn: string;
  defaultMeal: MealPlan;
  hotels: Array<{ name: string; stars: number; website: string; district: string }>;
}

export const DESTINATION_SEEDS: DestinationSeedSpec[] = [
  {
    "id": "dubai",
    "country": "UAE",
    "city": "Dubai",
    "region": "Middle East",
    "category": "Beach & Luxury City",
    "latitude": 25.2048,
    "longitude": 55.2708,
    "coverImageUrl": "/src/assets/images/dest_dubai_skyline_1796466861141.jpg",
    "isPopular": true,
    "descriptionUz": "Palm Jumeirah, Downtown Dubai va Jumeirah sohili bo'ylab individual bron qilish uchun katalog yo'nalishi.",
    "descriptionRu": "Направление каталога для индивидуального бронирования на Палм-Джумейра, в Даунтауне и Джумейре.",
    "descriptionEn": "Curated catalog destination across Palm Jumeirah, Downtown Dubai, and Jumeirah Beachfront.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Atlantis The Palm",
        "stars": 5,
        "website": "https://www.atlantis.com/dubai",
        "district": "Palm Jumeirah"
      },
      {
        "name": "Burj Al Arab Jumeirah",
        "stars": 5,
        "website": "https://www.jumeirah.com",
        "district": "Jumeirah Beach"
      },
      {
        "name": "Armani Hotel Dubai",
        "stars": 5,
        "website": "https://www.armanihotels.com",
        "district": "Downtown Dubai"
      },
      {
        "name": "Jumeirah Al Qasr",
        "stars": 5,
        "website": "https://www.jumeirah.com",
        "district": "Madinat Jumeirah"
      },
      {
        "name": "Rixos Premium Dubai JBR",
        "stars": 5,
        "website": "https://www.rixos.com",
        "district": "JBR Walk"
      },
      {
        "name": "One&Only Royal Mirage",
        "stars": 5,
        "website": "https://www.oneandonlyresorts.com",
        "district": "Al Sufouh"
      },
      {
        "name": "Address Downtown",
        "stars": 5,
        "website": "https://www.addresshotels.com",
        "district": "Downtown Dubai"
      },
      {
        "name": "Four Seasons Resort Dubai",
        "stars": 5,
        "website": "https://www.fourseasons.com/dubaijb",
        "district": "Jumeirah 2"
      }
    ]
  },
  {
    "id": "uae-abudhabi",
    "country": "UAE",
    "city": "Abu Dhabi",
    "region": "Middle East",
    "category": "Cultural & Resort",
    "latitude": 24.4539,
    "longitude": 54.3773,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Saadiyat oroli va Yas Island sohillaridagi kurort majmualari katalogi.",
    "descriptionRu": "Каталог курортных комплексов на островах Саадият и Яс в Абу-Даби.",
    "descriptionEn": "Catalog of luxury beachfront resorts across Saadiyat Island and Yas Island.",
    "defaultMeal": "HB",
    "hotels": [
      {
        "name": "Emirates Palace Mandarin Oriental",
        "stars": 5,
        "website": "https://www.mandarinoriental.com",
        "district": "Corniche"
      },
      {
        "name": "St. Regis Saadiyat Island Resort",
        "stars": 5,
        "website": "https://www.marriott.com",
        "district": "Saadiyat Island"
      },
      {
        "name": "Park Hyatt Abu Dhabi",
        "stars": 5,
        "website": "https://www.hyatt.com",
        "district": "Saadiyat Island"
      },
      {
        "name": "W Abu Dhabi Yas Island",
        "stars": 5,
        "website": "https://www.marriott.com",
        "district": "Yas Island"
      }
    ]
  },
  {
    "id": "istanbul",
    "country": "Turkey",
    "city": "Istanbul",
    "region": "Europe / Eurasia",
    "category": "Heritage & City",
    "latitude": 41.0082,
    "longitude": 28.9784,
    "coverImageUrl": "/src/assets/images/dest_istanbul_bosphorus_1796466861075.jpg",
    "isPopular": true,
    "descriptionUz": "Bosfor bo'yi va tarixiy yarimorol markazidagi mehmonxonalar katalogi.",
    "descriptionRu": "Каталог отелей вдоль Босфора и в историческом центре Стамбула.",
    "descriptionEn": "Istanbul catalog featuring historic Bosphorus palaces and boutique city hotels.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Çırağan Palace Kempinski",
        "stars": 5,
        "website": "https://www.kempinski.com",
        "district": "Beşiktaş, Bosphorus"
      },
      {
        "name": "Four Seasons Hotel Istanbul at the Bosphorus",
        "stars": 5,
        "website": "https://www.fourseasons.com/bosphorus",
        "district": "Beşiktaş"
      },
      {
        "name": "Mandarin Oriental Bosphorus",
        "stars": 5,
        "website": "https://www.mandarinoriental.com",
        "district": "Kuruçeşme"
      },
      {
        "name": "The Peninsula Istanbul",
        "stars": 5,
        "website": "https://www.peninsula.com/istanbul",
        "district": "Karaköy"
      },
      {
        "name": "Raffles Istanbul",
        "stars": 5,
        "website": "https://www.raffles.com/istanbul",
        "district": "Zorlu Center"
      },
      {
        "name": "Swissôtel The Bosphorus",
        "stars": 5,
        "website": "https://www.swissotel.com",
        "district": "Maçka"
      }
    ]
  },
  {
    "id": "antalya",
    "country": "Turkey",
    "city": "Antalya",
    "region": "Mediterranean",
    "category": "All-Inclusive Resort",
    "latitude": 36.8969,
    "longitude": 30.7133,
    "coverImageUrl": "/src/assets/images/dest_antalya_coast_1796466861191.jpg",
    "isPopular": true,
    "descriptionUz": "Belek, Lara va Kemer sohillaridagi Ultra All Inclusive kurort mehmonxonalari.",
    "descriptionRu": "Курортные отели Ultra All Inclusive на побережьях Белек, Лара и Кемер.",
    "descriptionEn": "Mediterranean resort packages across Belek, Lara, and Kemer.",
    "defaultMeal": "UAI",
    "hotels": [
      {
        "name": "Regnum Carya",
        "stars": 5,
        "website": "https://www.regnumhotels.com",
        "district": "Belek"
      },
      {
        "name": "Maxx Royal Belek Golf Resort",
        "stars": 5,
        "website": "https://www.maxxroyal.com",
        "district": "Belek"
      },
      {
        "name": "Rixos Premium Belek",
        "stars": 5,
        "website": "https://www.rixos.com",
        "district": "Belek"
      },
      {
        "name": "Cullinan Belek",
        "stars": 5,
        "website": "https://www.cullinanhotels.com",
        "district": "Belek"
      },
      {
        "name": "Titanic Mardan Palace",
        "stars": 5,
        "website": "https://www.titanic.com.tr",
        "district": "Kundu, Lara"
      },
      {
        "name": "Ng Phaselis Bay",
        "stars": 5,
        "website": "https://www.nghotels.com.tr",
        "district": "Göynük, Kemer"
      }
    ]
  },
  {
    "id": "turkey-bodrum",
    "country": "Turkey",
    "city": "Bodrum",
    "region": "Aegean Coast",
    "category": "Coastal Luxury",
    "latitude": 37.0344,
    "longitude": 27.4305,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Egey dengizi ko'rfazlaridagi xususiy plyajli villa va mehmonxonalar.",
    "descriptionRu": "Виллы и отели с приватными пляжами в бухтах Эгейского моря.",
    "descriptionEn": "Aegean coast villas and private cove resorts in Bodrum.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Mandarin Oriental Bodrum",
        "stars": 5,
        "website": "https://www.mandarinoriental.com",
        "district": "Göltürkbükü"
      },
      {
        "name": "The Bodrum EDITION",
        "stars": 5,
        "website": "https://www.editionhotels.com",
        "district": "Yalıkavak"
      },
      {
        "name": "Lujo Hotel Bodrum",
        "stars": 5,
        "website": "https://www.lujohotel.com",
        "district": "Güvercinlik"
      }
    ]
  },
  {
    "id": "sharm-el-sheikh",
    "country": "Egypt",
    "city": "Sharm El Sheikh",
    "region": "Red Sea",
    "category": "Red Sea Resort",
    "latitude": 27.9158,
    "longitude": 34.3299,
    "coverImageUrl": null,
    "isPopular": true,
    "descriptionUz": "Qizil dengiz marjon riflari bo'yidagi oilaviy va premium kurortlar.",
    "descriptionRu": "Семейные и премиум-курорты у коралловых рифов Красного моря.",
    "descriptionEn": "Red Sea reef resorts in Sharm El Sheikh for year-round escapes.",
    "defaultMeal": "AI",
    "hotels": [
      {
        "name": "Four Seasons Resort Sharm El Sheikh",
        "stars": 5,
        "website": "https://www.fourseasons.com/sharmelsheikh",
        "district": "Sharks Bay"
      },
      {
        "name": "Rixos Premium Seagate",
        "stars": 5,
        "website": "https://www.rixos.com",
        "district": "Nabq Bay"
      },
      {
        "name": "Rixos Sharm El Sheikh",
        "stars": 5,
        "website": "https://www.rixos.com",
        "district": "Nabq Bay"
      },
      {
        "name": "Savoy Sharm El Sheikh",
        "stars": 5,
        "website": "https://www.savoy-sharm.com",
        "district": "SOHO Square"
      },
      {
        "name": "Stella Di Mare Beach Hotel",
        "stars": 5,
        "website": "https://www.stelladimare.com",
        "district": "Naama Bay"
      }
    ]
  },
  {
    "id": "hurghada",
    "country": "Egypt",
    "city": "Hurghada",
    "region": "Red Sea",
    "category": "Red Sea Resort",
    "latitude": 27.2579,
    "longitude": 33.8116,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Sahl Hasheesh va El Gouna sohillaridagi kurort mehmonxonalari.",
    "descriptionRu": "Курортные отели в Сахл-Хашише и Эль-Гуне.",
    "descriptionEn": "Beachfront resorts in Sahl Hasheesh, Soma Bay, and El Gouna.",
    "defaultMeal": "AI",
    "hotels": [
      {
        "name": "The Oberoi Beach Resort Sahl Hasheesh",
        "stars": 5,
        "website": "https://www.oberoihotels.com",
        "district": "Sahl Hasheesh"
      },
      {
        "name": "Kempinski Hotel Soma Bay",
        "stars": 5,
        "website": "https://www.kempinski.com",
        "district": "Soma Bay"
      },
      {
        "name": "Steigenberger Aldau Beach Hotel",
        "stars": 5,
        "website": "https://www.steigenberger.com",
        "district": "Hurghada Marina"
      }
    ]
  },
  {
    "id": "maldives",
    "country": "Maldives",
    "city": "Maldives",
    "region": "Indian Ocean",
    "category": "Island Sanctuary",
    "latitude": 3.2028,
    "longitude": 73.2207,
    "coverImageUrl": "/src/assets/images/dest_maldives_atoll_1796466861070.jpg",
    "isPopular": true,
    "descriptionUz": "Shimoliy va Janubiy Male atollaridagi suv usti va plyaj villalari.",
    "descriptionRu": "Водные и пляжные виллы на атоллах Мальдивского архипелага.",
    "descriptionEn": "Overwater and beachfront villa sanctuaries across Maldivian atolls.",
    "defaultMeal": "FB",
    "hotels": [
      {
        "name": "Soneva Fushi",
        "stars": 5,
        "website": "https://soneva.com",
        "district": "Baa Atoll"
      },
      {
        "name": "Waldorf Astoria Maldives Ithaafushi",
        "stars": 5,
        "website": "https://www.hilton.com",
        "district": "South Malé Atoll"
      },
      {
        "name": "One&Only Reethi Rah",
        "stars": 5,
        "website": "https://www.oneandonlyresorts.com",
        "district": "North Malé Atoll"
      },
      {
        "name": "JOALI Maldives",
        "stars": 5,
        "website": "https://www.joali.com",
        "district": "Raa Atoll"
      },
      {
        "name": "The St. Regis Maldives Vommuli",
        "stars": 5,
        "website": "https://www.marriott.com",
        "district": "Dhaalu Atoll"
      },
      {
        "name": "Conrad Maldives Rangali Island",
        "stars": 5,
        "website": "https://www.hilton.com",
        "district": "South Ari Atoll"
      }
    ]
  },
  {
    "id": "thailand",
    "country": "Thailand",
    "city": "Phuket & Bangkok",
    "region": "Southeast Asia",
    "category": "Tropical Island & City",
    "latitude": 7.8804,
    "longitude": 98.3923,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Phuket va Bangkokdagi tropik kurortlar va shahar mehmonxonalari.",
    "descriptionRu": "Тропические курорты Пхукета и городские отели Бангкока.",
    "descriptionEn": "Andaman Sea coastal retreats in Phuket and riverside suites in Bangkok.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Amanpuri",
        "stars": 5,
        "website": "https://www.aman.com/resorts/amanpuri",
        "district": "Pansea Beach, Phuket"
      },
      {
        "name": "Trisara Phuket",
        "stars": 5,
        "website": "https://trisara.com",
        "district": "Nai Thon, Phuket"
      },
      {
        "name": "Rosewood Phuket",
        "stars": 5,
        "website": "https://www.rosewoodhotels.com",
        "district": "Emerald Bay"
      },
      {
        "name": "Mandarin Oriental Bangkok",
        "stars": 5,
        "website": "https://www.mandarinoriental.com",
        "district": "Chao Phraya River"
      }
    ]
  },
  {
    "id": "malaysia",
    "country": "Malaysia",
    "city": "Kuala Lumpur & Langkawi",
    "region": "Southeast Asia",
    "category": "Cosmopolitan & Island",
    "latitude": 3.139,
    "longitude": 101.6869,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Kuala-Lumpur markazi va Langkawi orolidagi tropik kurortlar.",
    "descriptionRu": "Отели в центре Куала-Лумпура и тропические курорты Лангкави.",
    "descriptionEn": "Twin-center Kuala Lumpur skyline hotels and Langkawi rainforest resorts.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Four Seasons Hotel Kuala Lumpur",
        "stars": 5,
        "website": "https://www.fourseasons.com/kualalumpur",
        "district": "KLCC"
      },
      {
        "name": "The Datai Langkawi",
        "stars": 5,
        "website": "https://www.thedatai.com",
        "district": "Datai Bay, Langkawi"
      },
      {
        "name": "Mandarin Oriental Kuala Lumpur",
        "stars": 5,
        "website": "https://www.mandarinoriental.com",
        "district": "Petronas Park"
      }
    ]
  },
  {
    "id": "indonesia",
    "country": "Indonesia",
    "city": "Bali",
    "region": "Southeast Asia",
    "category": "Island Retreat",
    "latitude": -8.4095,
    "longitude": 115.1889,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Ubud o'rmonlari va Uluwatu qoyalari bo'yidagi Bali villalari.",
    "descriptionRu": "Виллы в джунглях Убуда и на утесах Улувату на Бали.",
    "descriptionEn": "Bali cliffside ocean sanctuaries and Ubud rainforest retreats.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Four Seasons Resort Bali at Sayan",
        "stars": 5,
        "website": "https://www.fourseasons.com/sayan",
        "district": "Ubud"
      },
      {
        "name": "Bulgari Resort Bali",
        "stars": 5,
        "website": "https://www.bulgarihotels.com",
        "district": "Uluwatu"
      },
      {
        "name": "The Mulia Nusa Dua",
        "stars": 5,
        "website": "https://www.themulia.com",
        "district": "Nusa Dua"
      },
      {
        "name": "Ayana Resort Bali",
        "stars": 5,
        "website": "https://www.ayana.com",
        "district": "Jimbaran"
      }
    ]
  },
  {
    "id": "saudi-arabia",
    "country": "Saudi Arabia",
    "city": "Riyadh & AlUla",
    "region": "Middle East",
    "category": "Umrah & Heritage",
    "latitude": 24.7136,
    "longitude": 46.6753,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Ar-Riyod, Jidda, Makka va Madina hamda AlUla yo'nalishlari.",
    "descriptionRu": "Эр-Рияд, Джидда, Мекка, Медина и исторические отели Аль-Улы.",
    "descriptionEn": "Hospitality across Makkah, Madinah, Riyadh, and AlUla desert reserves.",
    "defaultMeal": "HB",
    "hotels": [
      {
        "name": "Raffles Makkah Palace",
        "stars": 5,
        "website": "https://www.raffles.com/makkah",
        "district": "Makkah Haram"
      },
      {
        "name": "The Oberoi Madina",
        "stars": 5,
        "website": "https://www.oberoihotels.com",
        "district": "Madinah"
      },
      {
        "name": "Four Seasons Hotel Riyadh",
        "stars": 5,
        "website": "https://www.fourseasons.com/riyadh",
        "district": "Kingdom Centre"
      },
      {
        "name": "Habitas AlUla",
        "stars": 5,
        "website": "https://www.ourhabitas.com",
        "district": "Ashar Valley"
      }
    ]
  },
  {
    "id": "qatar",
    "country": "Qatar",
    "city": "Doha",
    "region": "Middle East",
    "category": "Arabian Gulf Luxury",
    "latitude": 25.2854,
    "longitude": 51.531,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Doha West Bay, Pearl-Qatar va Lusail hududlaridagi mehmonxonalar.",
    "descriptionRu": "Отели в районах Вест-Бэй, Жемчужина Катара и Лусаил в Дохе.",
    "descriptionEn": "Doha luxury hotels along West Bay, The Pearl, and Msheireb.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Mandarin Oriental Doha",
        "stars": 5,
        "website": "https://www.mandarinoriental.com",
        "district": "Msheireb Downtown"
      },
      {
        "name": "The St. Regis Doha",
        "stars": 5,
        "website": "https://www.marriott.com",
        "district": "West Bay"
      },
      {
        "name": "Raffles Doha",
        "stars": 5,
        "website": "https://www.raffles.com/doha",
        "district": "Katara Towers, Lusail"
      }
    ]
  },
  {
    "id": "oman",
    "country": "Oman",
    "city": "Muscat",
    "region": "Middle East",
    "category": "Coastal & Mountain",
    "latitude": 23.588,
    "longitude": 58.3829,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Maskat sohillari va Jabal Akhdar tog'laridagi sokin dam olish maskanlari.",
    "descriptionRu": "Спокойные курорты на побережье Маската и в горах Джабаль-Ахдар.",
    "descriptionEn": "Muscat beachfront sanctuaries and Jabal Akhdar mountain resorts.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "The Chedi Muscat",
        "stars": 5,
        "website": "https://www.chedimuscat.com",
        "district": "Al Ghubra"
      },
      {
        "name": "Al Bustan Palace Ritz-Carlton",
        "stars": 5,
        "website": "https://www.ritzcarlton.com",
        "district": "Muscat Coast"
      },
      {
        "name": "Anantara Al Jabal Al Akhdar",
        "stars": 5,
        "website": "https://www.anantara.com",
        "district": "Al Jabal Al Akhdar"
      }
    ]
  },
  {
    "id": "azerbaijan",
    "country": "Azerbaijan",
    "city": "Baku",
    "region": "Caucasus",
    "category": "City & Caspian Coast",
    "latitude": 40.4093,
    "longitude": 49.8671,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Boku bulvari, Icherisheher va Shahdag tog' kurortlari katalogi.",
    "descriptionRu": "Отели на Бакинском бульваре, в Ичери-Шехер и на курорте Шахдаг.",
    "descriptionEn": "Baku Caspian boulevard hotels and Shahdag mountain escapes.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Four Seasons Hotel Baku",
        "stars": 5,
        "website": "https://www.fourseasons.com/baku",
        "district": "Neftchilar Ave"
      },
      {
        "name": "Fairmont Baku Flame Towers",
        "stars": 5,
        "website": "https://www.fairmont.com/baku",
        "district": "Flame Towers"
      },
      {
        "name": "JW Marriott Absheron Baku",
        "stars": 5,
        "website": "https://www.marriott.com",
        "district": "Azadliq Square"
      }
    ]
  },
  {
    "id": "georgia",
    "country": "Georgia",
    "city": "Tbilisi & Batumi",
    "region": "Caucasus",
    "category": "Culture & Mountain",
    "latitude": 41.7151,
    "longitude": 44.8271,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Tbilisi tarixiy markazi, Kazbegi tog'lari va Batumi Qora dengiz sohili.",
    "descriptionRu": "Исторический центр Тбилиси, горы Казбеги и Черноморское побережье Батуми.",
    "descriptionEn": "Tbilisi boutique heritage hotels, Kazbegi alpine views, and Batumi coast.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Stamba Hotel Tbilisi",
        "stars": 5,
        "website": "https://stambahotel.com",
        "district": "Vera, Tbilisi"
      },
      {
        "name": "The Biltmore Hotel Tbilisi",
        "stars": 5,
        "website": "https://www.millenniumhotels.com",
        "district": "Rustaveli Ave"
      },
      {
        "name": "Rooms Hotel Kazbegi",
        "stars": 4,
        "website": "https://roomshotels.com",
        "district": "Stepantsminda"
      }
    ]
  },
  {
    "id": "italy",
    "country": "Italy",
    "city": "Rome & Milan",
    "region": "Western Europe",
    "category": "European Heritage",
    "latitude": 41.9028,
    "longitude": 12.4964,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Rim, Milan, Florensiya va Komo ko'li bo'yidagi klassik Italiya saroylari.",
    "descriptionRu": "Классические отели и палаццо в Риме, Милане, Флоренции и на озере Комо.",
    "descriptionEn": "Italian grand hotels across Rome, Milan, Florence, and Lake Como.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Hotel Eden Rome",
        "stars": 5,
        "website": "https://www.dorchestercollection.com",
        "district": "Via Veneto, Rome"
      },
      {
        "name": "Bulgari Hotel Milano",
        "stars": 5,
        "website": "https://www.bulgarihotels.com",
        "district": "Brera, Milan"
      },
      {
        "name": "Grand Hotel Tremezzo",
        "stars": 5,
        "website": "https://www.grandhoteltremezzo.com",
        "district": "Lake Como"
      }
    ]
  },
  {
    "id": "france",
    "country": "France",
    "city": "Paris & Nice",
    "region": "Western Europe",
    "category": "Haute Couture & Riviera",
    "latitude": 48.8566,
    "longitude": 2.3522,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Parij markazi va Moviy Sohil (Cote d'Azur) bo'yidagi hashamatli mehmonxonalar.",
    "descriptionRu": "Исторические отели Парижа и курорты Лазурного берега.",
    "descriptionEn": "Parisian palace hotels and French Riviera coastal landmarks.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Hôtel Plaza Athénée",
        "stars": 5,
        "website": "https://www.dorchestercollection.com",
        "district": "Avenue Montaigne, Paris"
      },
      {
        "name": "Ritz Paris",
        "stars": 5,
        "website": "https://www.ritzparis.com",
        "district": "Place Vendôme, Paris"
      },
      {
        "name": "Hotel Negresco Nice",
        "stars": 5,
        "website": "https://www.hotel-negresco-nice.com",
        "district": "Promenade des Anglais"
      }
    ]
  },
  {
    "id": "spain",
    "country": "Spain",
    "city": "Barcelona & Madrid",
    "region": "Western Europe",
    "category": "Art & Mediterranean",
    "latitude": 41.3874,
    "longitude": 2.1686,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Barselona, Madrid va Marbella bo'ylab sayohat paketlari.",
    "descriptionRu": "Туристические пакеты в Барселону, Мадрид и Марбелью.",
    "descriptionEn": "Spanish architectural hotels in Barcelona, Madrid, and Marbella.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Mandarin Oriental Barcelona",
        "stars": 5,
        "website": "https://www.mandarinoriental.com",
        "district": "Passeig de Gràcia"
      },
      {
        "name": "Hotel Arts Barcelona",
        "stars": 5,
        "website": "https://www.hotelartsbarcelona.com",
        "district": "Port Olímpic"
      },
      {
        "name": "Mandarin Oriental Ritz Madrid",
        "stars": 5,
        "website": "https://www.mandarinoriental.com",
        "district": "Retiro District"
      }
    ]
  },
  {
    "id": "greece",
    "country": "Greece",
    "city": "Athens & Santorini",
    "region": "Mediterranean",
    "category": "Aegean Islands",
    "latitude": 37.9838,
    "longitude": 23.7275,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Afina Rivyerasi, Santorini va Mikonos orollaridagi kurortlar.",
    "descriptionRu": "Курорты Афинской Ривьеры, Санторини и Миконоса.",
    "descriptionEn": "Aegean island cliffside suites in Santorini and Athenian Riviera resorts.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Four Seasons Astir Palace Hotel Athens",
        "stars": 5,
        "website": "https://www.fourseasons.com/athens",
        "district": "Vouliagmeni"
      },
      {
        "name": "Canaves Oia Epitome",
        "stars": 5,
        "website": "https://canaves.com",
        "district": "Oia, Santorini"
      },
      {
        "name": "Hotel Grande Bretagne",
        "stars": 5,
        "website": "https://www.grandebretagne.gr",
        "district": "Syntagma, Athens"
      }
    ]
  },
  {
    "id": "switzerland",
    "country": "Switzerland",
    "city": "Zurich & Zermatt",
    "region": "Alpine Europe",
    "category": "Alpine Luxury",
    "latitude": 46.0207,
    "longitude": 7.7491,
    "coverImageUrl": "/src/assets/images/dest_swiss_alps_1796466862069.jpg",
    "isPopular": true,
    "descriptionUz": "Syurix, Jeneva ko'li va Zermatt Alp tog'laridagi klassik shveytsarcha mehmonxonalar.",
    "descriptionRu": "Классические швейцарские отели в Цюрихе, на Женевском озере и в Церматте.",
    "descriptionEn": "Swiss alpine grand hotels across Zurich, St. Moritz, and Zermatt.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Badrutt’s Palace Hotel",
        "stars": 5,
        "website": "https://www.badruttspalace.com",
        "district": "St. Moritz"
      },
      {
        "name": "The Dolder Grand",
        "stars": 5,
        "website": "https://www.thedoldergrand.com",
        "district": "Zurich"
      },
      {
        "name": "Mont Cervin Palace",
        "stars": 5,
        "website": "https://www.montcervinpalace.ch",
        "district": "Zermatt"
      }
    ]
  },
  {
    "id": "japan",
    "country": "Japan",
    "city": "Tokyo & Kyoto",
    "region": "East Asia",
    "category": "Cultural & Modern",
    "latitude": 35.6762,
    "longitude": 139.6503,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Tokio metropolisi va Kioto an'anaviy ryokan mehmonxonalari.",
    "descriptionRu": "Отели Токио и традиционные рёканы Киото.",
    "descriptionEn": "Architectural skyline hotels in Tokyo and serene sanctuary stays in Kyoto.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Aman Tokyo",
        "stars": 5,
        "website": "https://www.aman.com/hotels/aman-tokyo",
        "district": "Otemachi, Tokyo"
      },
      {
        "name": "Park Hyatt Kyoto",
        "stars": 5,
        "website": "https://www.hyatt.com",
        "district": "Higashiyama, Kyoto"
      },
      {
        "name": "The Ritz-Carlton Kyoto",
        "stars": 5,
        "website": "https://www.ritzcarlton.com",
        "district": "Kamogawa River"
      }
    ]
  },
  {
    "id": "south-korea",
    "country": "South Korea",
    "city": "Seoul",
    "region": "East Asia",
    "category": "Metropolitan & Wellness",
    "latitude": 37.5665,
    "longitude": 126.978,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Seulning Gangnam, Myeongdong va Jamsil hududlaridagi zamonaviy mehmonxonalar.",
    "descriptionRu": "Современные отели в районах Каннам, Мёндон и Чамсиль в Сеуле.",
    "descriptionEn": "Contemporary Seoul luxury towers in Gangnam, Jamsil, and Gwanghwamun.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Signiel Seoul",
        "stars": 5,
        "website": "https://www.lottehotel.com",
        "district": "Lotte World Tower, Jamsil"
      },
      {
        "name": "Four Seasons Hotel Seoul",
        "stars": 5,
        "website": "https://www.fourseasons.com/seoul",
        "district": "Gwanghwamun"
      },
      {
        "name": "Josun Palace Seoul",
        "stars": 5,
        "website": "https://www.marriott.com",
        "district": "Gangnam"
      }
    ]
  },
  {
    "id": "china",
    "country": "China",
    "city": "Beijing & Shanghai",
    "region": "East Asia",
    "category": "Imperial & Skyline",
    "latitude": 31.2304,
    "longitude": 121.4737,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Shanxay Bund, Pekin va Sanya kurort oroli yo'nalishlari.",
    "descriptionRu": "Набережная Вайтань в Шанхае, Пекин и курортный остров Хайнань (Санья).",
    "descriptionEn": "Shanghai Bund icons, Beijing courtyards, and Sanya tropical bays.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "The Peninsula Shanghai",
        "stars": 5,
        "website": "https://www.peninsula.com/shanghai",
        "district": "The Bund"
      },
      {
        "name": "Rosewood Beijing",
        "stars": 5,
        "website": "https://www.rosewoodhotels.com",
        "district": "Chaoyang District"
      },
      {
        "name": "Atlantis Sanya",
        "stars": 5,
        "website": "https://www.atlantissanya.com",
        "district": "Haitang Bay, Sanya"
      }
    ]
  },
  {
    "id": "vietnam",
    "country": "Vietnam",
    "city": "Phu Quoc & Da Nang",
    "region": "Southeast Asia",
    "category": "Coastal Resort",
    "latitude": 10.2899,
    "longitude": 103.984,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Phu Quoc oroli, Da Nang va Nha Trang sohillaridagi kurortlar.",
    "descriptionRu": "Курорты острова Фукуок, Дананга и Нячанга.",
    "descriptionEn": "Coastal retreats across Phu Quoc Island, Da Nang Peninsula, and Nha Trang.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "JW Marriott Phu Quoc Emerald Bay",
        "stars": 5,
        "website": "https://www.marriott.com",
        "district": "Khem Beach, Phu Quoc"
      },
      {
        "name": "InterContinental Danang Sun Peninsula",
        "stars": 5,
        "website": "https://www.danang.intercontinental.com",
        "district": "Son Tra Peninsula"
      },
      {
        "name": "Regent Phu Quoc",
        "stars": 5,
        "website": "https://phuquoc.regenthotels.com",
        "district": "Long Beach, Phu Quoc"
      }
    ]
  },
  {
    "id": "austria",
    "country": "Austria",
    "city": "Vienna",
    "region": "Central Europe",
    "category": "Imperial & Culture",
    "latitude": 48.2082,
    "longitude": 16.3738,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Vena imperatorlik saroylari, opera mavsumi va klassik Avstriya mehmondo'stligi.",
    "descriptionRu": "Императорские дворцы Вены, оперные сезоны и классическое австрийское гостеприимство.",
    "descriptionEn": "Imperial grand hotels in the heart of Vienna near the State Opera and Hofburg.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Hotel Sacher Wien",
        "stars": 5,
        "website": "https://www.sacher.com",
        "district": "Innere Stadt, Vienna"
      },
      {
        "name": "Rosewood Vienna",
        "stars": 5,
        "website": "https://www.rosewoodhotels.com",
        "district": "Petersplatz, Vienna"
      },
      {
        "name": "Park Hyatt Vienna",
        "stars": 5,
        "website": "https://www.hyatt.com",
        "district": "Am Hof, Vienna"
      }
    ]
  },
  {
    "id": "united-kingdom",
    "country": "United Kingdom",
    "city": "London",
    "region": "Western Europe",
    "category": "Royal & Heritage City",
    "latitude": 51.5072,
    "longitude": -0.1276,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Londonning Mayfair, Knightsbridge va Strand hududlaridagi tarixiy mehmonxonalar.",
    "descriptionRu": "Исторические отели Лондона в районах Мейфэр, Найтсбридж и Стрэнд.",
    "descriptionEn": "Iconic London heritage stays across Mayfair, Knightsbridge, and the Thames.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Claridge's London",
        "stars": 5,
        "website": "https://www.claridges.co.uk",
        "district": "Mayfair, London"
      },
      {
        "name": "The Connaught",
        "stars": 5,
        "website": "https://www.the-connaught.co.uk",
        "district": "Carlos Place, Mayfair"
      },
      {
        "name": "The Savoy",
        "stars": 5,
        "website": "https://www.thesavoylondon.com",
        "district": "Strand, London"
      }
    ]
  },
  {
    "id": "singapore",
    "country": "Singapore",
    "city": "Singapore",
    "region": "Southeast Asia",
    "category": "Futuristic Skyline & Resort",
    "latitude": 1.3521,
    "longitude": 103.8198,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Marina Bay, Orchard Road va Sentosa orolidagi zamonaviy Singapur kurortlari.",
    "descriptionRu": "Современные отели Марина-Бэй, Орчард-роуд и курортного острова Сентоза в Сингапуре.",
    "descriptionEn": "Singapore skyline landmarks around Marina Bay and lush Sentosa Island retreats.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Marina Bay Sands",
        "stars": 5,
        "website": "https://www.marinabaysands.com",
        "district": "Marina Bay"
      },
      {
        "name": "Raffles Singapore",
        "stars": 5,
        "website": "https://www.raffles.com/singapore",
        "district": "Beach Road"
      },
      {
        "name": "Capella Singapore",
        "stars": 5,
        "website": "https://capellahotels.com",
        "district": "Sentosa Island"
      }
    ]
  },
  {
    "id": "czech-republic",
    "country": "Czech Republic",
    "city": "Prague",
    "region": "Central Europe",
    "category": "Historic City & Wellness",
    "latitude": 50.0755,
    "longitude": 14.4378,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Praganing Vltava daryosi bo'yi va Eski Shahar markazidagi butik mehmonxonalar.",
    "descriptionRu": "Исторические отели Праги у Карлова моста и на берегах Влтавы.",
    "descriptionEn": "Prague old-town luxury palaces steps from Charles Bridge and Prague Castle.",
    "defaultMeal": "BB",
    "hotels": [
      {
        "name": "Four Seasons Hotel Prague",
        "stars": 5,
        "website": "https://www.fourseasons.com/prague",
        "district": "Old Town, Vltava"
      },
      {
        "name": "Augustine Prague",
        "stars": 5,
        "website": "https://www.marriott.com",
        "district": "Malá Strana"
      },
      {
        "name": "Mandarin Oriental Prague",
        "stars": 5,
        "website": "https://www.mandarinoriental.com",
        "district": "Malá Strana"
      }
    ]
  },
  {
    "id": "sri-lanka",
    "country": "Sri Lanka",
    "city": "Colombo & Tangalle",
    "region": "South Asia",
    "category": "Tropical Coast & Tea Hills",
    "latitude": 6.9271,
    "longitude": 79.8612,
    "coverImageUrl": null,
    "isPopular": false,
    "descriptionUz": "Shri-Lankaning Hind okeani sohillari, Tangalle va Galle qirg'oq kurortlari.",
    "descriptionRu": "Пляжные курорты Шри-Ланки на побережье Индийского океана в Тангалле и Галле.",
    "descriptionEn": "Indian Ocean beachfront sanctuaries in Tangalle, Weligama, and Colombo.",
    "defaultMeal": "HB",
    "hotels": [
      {
        "name": "Amanwella Tangalle",
        "stars": 5,
        "website": "https://www.aman.com/resorts/amanwella",
        "district": "Tangalle Coast"
      },
      {
        "name": "Cape Weligama",
        "stars": 5,
        "website": "https://www.resplendentceylon.com",
        "district": "Weligama Bay"
      },
      {
        "name": "Shangri-La Colombo",
        "stars": 5,
        "website": "https://www.shangri-la.com",
        "district": "Galle Face, Colombo"
      }
    ]
  }
];

const DURATION_OPTIONS = [5, 6, 7, 8, 9, 10, 12, 14] as const;
const MEAL_VARIATIONS: MealPlan[] = ['BB', 'HB', 'FB', 'AI', 'UAI', 'RO'];

export function buildSeedDestinations(): Destination[] {
  return DESTINATION_SEEDS.map((d) => ({
    id: d.id,
    country: d.country,
    city: d.city,
    region: d.region,
    descriptionUz: d.descriptionUz,
    descriptionRu: d.descriptionRu,
    descriptionEn: d.descriptionEn,
    latitude: d.latitude,
    longitude: d.longitude,
    coverImageUrl: d.coverImageUrl,
    category: d.category,
    isPopular: d.isPopular,
  }));
}

export function buildSeed350Tours(totalCount = 364): Tour[] {
  const tours: Tour[] = [];

  for (let i = 0; i < totalCount; i++) {
    const seq = i + 1;
    const id = `IMP-${String(seq).padStart(3, '0')}`;
    const dest = DESTINATION_SEEDS[i % DESTINATION_SEEDS.length];
    const hotelIndex = Math.floor(i / DESTINATION_SEEDS.length) % dest.hotels.length;
    const cycleRound = Math.floor(i / (DESTINATION_SEEDS.length * dest.hotels.length)) + 1;
    const baseHotel = dest.hotels[hotelIndex];

    const durationNights = DURATION_OPTIONS[(i + hotelIndex) % DURATION_OPTIONS.length];
    const mealPlan =
      cycleRound === 1
        ? dest.defaultMeal
        : MEAL_VARIATIONS[(i + cycleRound) % MEAL_VARIATIONS.length];

    const packageVariantLabel =
      cycleRound > 1 ? ` (${durationNights} kecha · ${mealPlan})` : '';
    const hotelName = `${baseHotel.name}${packageVariantLabel}`;
    const slug = slugifyTour(id, dest.city, `${baseHotel.name}-${durationNights}n-${mealPlan}`);

    const isFeatured = i < 6;
    const isSpecialOffer = i >= 6 && i < 9;

    tours.push({
      id,
      slug,
      country: dest.country,
      destination: dest.city,
      hotelName,
      hotelStars: baseHotel.stars,
      hotelPhotos: [], // STRICT: Never invent or duplicate unrelated hotel photos
      hotelGallery: [],
      hotelLocation: `${baseHotel.district}, ${dest.city}, ${dest.country}`,
      latitude: dest.latitude,
      longitude: dest.longitude,
      officialWebsite: baseHotel.website,
      durationNights,
      departureCity: 'Toshkent (TAS)',
      departureDate: null, // STRICT: Not verified until admin/supplier confirmation
      returnDate: null,
      availableDates: [],
      availablePlaces: null,
      price: null, // STRICT: Price on request until verified
      pricePerPerson: null,
      priceForTwo: null,
      priceValidUntil: null,
      lastVerifiedAt: null,
      supplierInfo: null,
      currency: 'USD',
      priceStatus: 'on_request',
      mealPlan,
      flightInfo: null, // STRICT: Not verified until verified airline allotment
      transferInfo: null,
      facilities: [],
      includedServices: [
        "Individual tur dasturi bo'yicha bron konsultatsiyasi",
        "Mehmonxona joylashuvi va xona toifasini tekshirish",
        "Viza va sug'urta bo'yicha rasmiy yo'l-yo'riq",
      ],
      excludedServices: [
        "Aviachipta (jadval va tarif bron vaqtida tasdiqlanadi)",
        "Shaxsiy xarajatlar va qo'shimcha ekskursiyalar",
      ],
      descriptionUz: `${dest.city} (${dest.country}) yo'nalishidagi ${baseHotel.name} (${baseHotel.stars}★) mehmonxonasi uchun ${durationNights} kechalik individual sayohat paketi. Aniq narx, parvoz jadvali va mavjud sanalar rasmiy hamkorlar orqali so'rov asosida tasdiqlanadi.`,
      descriptionRu: `Индивидуальный туристический пакет в ${dest.city} (${dest.country}), отель ${baseHotel.name} (${baseHotel.stars}★), ${durationNights} ночей. Точная стоимость, расписание рейсов и наличие мест подтверждаются по официальному запросу.`,
      descriptionEn: `Bespoke ${durationNights}-night itinerary slot at ${baseHotel.name} (${baseHotel.stars}★) in ${dest.city}, ${dest.country}. Exact rates, flight schedules, and live room availability are verified upon official supplier confirmation.`,
      verificationStatus: 'unverified',
      isAvailable: true,
      isFeatured,
      isSpecialOffer,
      specialOfferNote: isSpecialOffer
        ? "So'rov bo'yicha mavsumiy shartlar — admin tasdig'idan keyin faollashadi"
        : null,
      sourceNote:
        "Tasdiqlanmagan katalog paketi — narx, parvoz jadvali va mehmonxona suratlari administrator tomonidan rasmiy manba orqali kiritiladi.",
      updatedAt: '2026-12-05T00:00:00.000Z',
    });
  }

  return tours;
}

let cachedSeedTours: Tour[] | null = null;
let cachedSeedDestinations: Destination[] | null = null;

export function getCachedSeedTours(): Tour[] {
  if (!cachedSeedTours) {
    cachedSeedTours = buildSeed350Tours();
  }
  return cachedSeedTours;
}

export function getSeedDestinationsWithCounts(): Destination[] {
  if (!cachedSeedDestinations) {
    const tours = getCachedSeedTours();
    cachedSeedDestinations = buildSeedDestinations().map((dest) => {
      const matching = tours.filter(
        (t) =>
          t.isAvailable &&
          t.country.toLowerCase() === dest.country.toLowerCase() &&
          t.destination.toLowerCase() === dest.city.toLowerCase()
      );
      return {
        ...dest,
        tourCount: matching.length,
        verifiedCount: matching.filter((t) => t.verificationStatus === 'verified').length,
      };
    });
  }
  return cachedSeedDestinations;
}

export function extractTourIdPrefix(idOrSlug: string): string | null {
  const clean = idOrSlug.trim();
  const match = /^(imp-\d+)(?:$|-)/i.exec(clean);
  return match ? match[1].toUpperCase() : null;
}

export function sanitizePostgrestSearchQuery(raw: string): string {
  return raw
    .trim()
    .replace(/[,%().*\\']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

function normalizeHotelMatchKey(name: string): string {
  return name
    .replace(/\s*\([^)]*\)\s*$/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\u0400-\u04ff]+/g, ' ')
    .trim();
}

export function enrichHotelsWithTourMedia(
  hotels: Hotel[],
  tours: Array<{
    id: string;
    slug: string;
    hotelName: string;
    country: string;
    hotelPhotos?: string[];
    hotelGallery?: Array<{ url: string; isMain?: boolean }>;
  }>
): Hotel[] {
  if (!Array.isArray(hotels) || hotels.length === 0) return [];
  const tourByKey = new Map<
    string,
    { id: string; slug: string; photos: string[] }
  >();

  for (const tour of Array.isArray(tours) ? tours : []) {
    if (!tour || typeof tour !== 'object') continue;
    const key = `${tour.country.trim().toLowerCase()}::${normalizeHotelMatchKey(tour.hotelName)}`;
    const galleryUrls = Array.isArray(tour.hotelGallery)
      ? tour.hotelGallery.map((g) => g?.url).filter((u): u is string => Boolean(u))
      : [];
    const photoUrls = Array.isArray(tour.hotelPhotos)
      ? tour.hotelPhotos.filter((u): u is string => Boolean(u))
      : [];
    const mergedPhotos = galleryUrls.length > 0 ? galleryUrls : photoUrls;

    const existing = tourByKey.get(key);
    if (!existing) {
      tourByKey.set(key, { id: tour.id, slug: tour.slug, photos: mergedPhotos });
    } else if (existing.photos.length === 0 && mergedPhotos.length > 0) {
      tourByKey.set(key, { id: tour.id, slug: tour.slug, photos: mergedPhotos });
    }
  }

  return hotels.map((hotel) => {
    const key = `${hotel.country.trim().toLowerCase()}::${normalizeHotelMatchKey(hotel.name)}`;
    const matched = tourByKey.get(key);
    if (!matched) return hotel;

    const ownPhotos = Array.isArray(hotel.photos) ? hotel.photos : [];
    const nextPhotos = ownPhotos.length > 0 ? ownPhotos : matched.photos;
    return {
      ...hotel,
      photos: nextPhotos,
      matchedTourId: matched.id || hotel.matchedTourId,
      matchedTourSlug: matched.slug || hotel.matchedTourSlug,
    };
  });
}

export function findSeedTourByIdOrSlug(idOrSlug: string): Tour | null {
  const clean = idOrSlug.trim();
  if (!clean) return null;
  const upper = clean.toUpperCase();
  const lower = clean.toLowerCase();
  const list = getCachedSeedTours();
  const exact =
    list.find((t) => t.id.toUpperCase() === upper || t.slug.toLowerCase() === lower) ?? null;
  if (exact) return exact;

  const prefixId = extractTourIdPrefix(clean);
  if (prefixId) {
    return list.find((t) => t.id.toUpperCase() === prefixId) ?? null;
  }
  return null;
}

export function querySeedTours(filters: CatalogFilters = {}): PaginatedToursResponse {
  let list = filterToursList(getCachedSeedTours(), {
    country: filters.country,
    destination: filters.destination,
    stars: filters.stars,
    mealPlan: filters.mealPlan,
    maxPrice: filters.maxPrice,
    q: filters.q,
  });

  if (filters.duration) {
    list = list.filter((t) => t.durationNights === filters.duration);
  }
  if (filters.departureDate) {
    list = list.filter(
      (t) => t.departureDate === filters.departureDate || t.availableDates.includes(filters.departureDate!)
    );
  }
  if (filters.minPrice !== undefined) {
    list = list.filter(
      (t) => t.verificationStatus === 'verified' && t.price !== null && t.price >= filters.minPrice!
    );
  }
  if (filters.verificationStatus) {
    list = list.filter((t) => t.verificationStatus === filters.verificationStatus);
  }
  if (filters.featured) {
    list = list.filter((t) => t.isFeatured);
  }
  if (filters.specialOffer) {
    list = list.filter((t) => t.isSpecialOffer);
  }

  const sort = filters.sort || 'default';
  if (sort === 'price_asc') {
    list = [...list].sort((a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER));
  } else if (sort === 'price_desc') {
    list = [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  } else if (sort === 'stars_desc') {
    list = [...list].sort((a, b) => b.hotelStars - a.hotelStars || a.id.localeCompare(b.id));
  } else if (sort === 'newest') {
    list = [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id.localeCompare(a.id));
  } else {
    list = [...list].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.id.localeCompare(b.id));
  }

  const pageNum = Number(filters.page ?? 1);
  const page = Number.isFinite(pageNum) && pageNum >= 1 ? Math.floor(pageNum) : 1;
  const limitNum = Number(filters.limit ?? 12);
  const limit = Number.isFinite(limitNum) && limitNum >= 1 ? Math.min(48, Math.floor(limitNum)) : 12;
  const total = list.length;
  const verifiedTotal = list.filter((t) => t.verificationStatus === 'verified').length;
  const start = (page - 1) * limit;

  return {
    items: list.slice(start, start + limit),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    verifiedTotal,
  };
}

let cachedSeedHotels: Hotel[] | null = null;

export function getSeedHotels(): Hotel[] {
  if (!cachedSeedHotels) {
    const hotels: Hotel[] = [];
    let idx = 1;
    for (const dest of DESTINATION_SEEDS) {
      for (const h of dest.hotels) {
        hotels.push({
          id: `htl-imp-${String(idx++).padStart(3, '0')}`,
          name: h.name,
          country: dest.country,
          city: dest.city,
          stars: h.stars,
          location: `${h.district}, ${dest.city}, ${dest.country}`,
          descriptionUz: `${dest.city} (${dest.country}) hududidagi ${h.name} (${h.stars}★) mehmonxonasi.`,
          descriptionRu: `Отель ${h.name} (${h.stars}★) в ${dest.city} (${dest.country}).`,
          descriptionEn: `${h.name} (${h.stars}★) hospitality property in ${dest.city}, ${dest.country}.`,
          photos: [],
          facilities: [],
          officialWebsite: h.website,
          isDemo: false,
          isPublished: true,
          updatedAt: '2026-12-05T00:00:00.000Z',
        });
      }
    }
    cachedSeedHotels = enrichHotelsWithTourMedia(hotels, getCachedSeedTours());
  }
  return cachedSeedHotels;
}

export function getSeedOffers(): Offer[] {
  return [
    {
      id: 'off-dubai-luxury',
      titleUz: 'Dubay individual sayohat paketi',
      titleRu: 'Индивидуальный турпакет в Дубай',
      titleEn: 'Dubai Bespoke Luxury Package',
      badge: 'PREMIUM',
      country: 'UAE',
      destination: 'Dubai',
      discountText: "So'rov asosida",
      validUntil: null,
      descriptionUz:
        "JBR va Palm Jumeirah hududidagi 5★ mehmonxonalar — joriy narx va mavjud xonalar so'rov asosida hisoblanadi.",
      descriptionRu:
        'Отели 5★ в районах JBR и Palm Jumeirah — актуальная стоимость и наличие рассчитываются по запросу.',
      descriptionEn:
        '5★ properties in JBR and Palm Jumeirah — live availability and tariffs confirmed upon request.',
      imageUrl: '/src/assets/images/dest_dubai_skyline_1796466861141.jpg',
      tourId: 'IMP-001',
      isPublished: true,
      isDemo: false,
      updatedAt: '2026-12-05T00:00:00.000Z',
    },
    {
      id: 'off-maldives-villa',
      titleUz: 'Maldiv orollari — suv usti villalari',
      titleRu: 'Мальдивы — виллы на воде',
      titleEn: 'Maldives Water Villa Collection',
      badge: 'VIP',
      country: 'Maldives',
      destination: 'Malé Atolls',
      discountText: "So'rov asosida",
      validUntil: null,
      descriptionUz:
        "Gidrosamolyot transferi va mavsumiy tariflar shaxsiy so'rov orqali tasdiqlanadi.",
      descriptionRu:
        'Гидросамолёт и сезонные тарифы подтверждаются по индивидуальному запросу.',
      descriptionEn:
        'Seaplane transfers and seasonal villa rates verified individually upon request.',
      imageUrl: '/src/assets/images/dest_maldives_atoll_1796466861070.jpg',
      tourId: 'IMP-041',
      isPublished: true,
      isDemo: false,
      updatedAt: '2026-12-05T00:00:00.000Z',
    },
    {
      id: 'off-antalya-family',
      titleUz: 'Antaliya va Belek oilaviy kurortlari',
      titleRu: 'Семейные курорты Анталии и Белека',
      titleEn: 'Antalya & Belek Family Resorts',
      badge: 'TOP',
      country: 'Turkey',
      destination: 'Antalya',
      discountText: "So'rov asosida",
      validUntil: null,
      descriptionUz:
        "Oilaviy joylashuv va Ultra All Inclusive shartlari bron so'rovi bo'yicha tasdiqlanadi.",
      descriptionRu:
        'Семейное размещение и тариф Ultra All Inclusive подтверждаются при оформлении заявки.',
      descriptionEn:
        'Family suites and Ultra All Inclusive packages confirmed directly on inquiry.',
      imageUrl: '/src/assets/images/dest_antalya_coast_1796466861191.jpg',
      tourId: 'IMP-015',
      isPublished: true,
      isDemo: false,
      updatedAt: '2026-12-05T00:00:00.000Z',
    },
  ];
}

export function getSeedNews(): NewsItem[] {
  return [
    {
      id: 'news-concierge-service',
      slug: 'imp-concierge-transparent-pricing',
      titleUz: 'Yangi mavsum uchun shaffof bron qilish xizmati',
      titleRu: 'Прозрачный стандарт бронирования нового сезона',
      titleEn: 'Transparent Booking Concierge for the New Season',
      summaryUz:
        "Har bir yo'nalish bo'yicha aniq narx va parvoz jadvali rasmiy hamkorlar orqali tasdiqlanadi.",
      summaryRu:
        'Точная стоимость и расписание перелётов подтверждаются напрямую через официальных партнёров.',
      summaryEn:
        'Exact flight schedules and hotel rates are verified directly with official hospitality partners.',
      bodyUz:
        "IMPERIYA TRAVEL.UZ barcha turlar va mehmonxonalar bo'yicha mijozlarga bevosita Telegram (@Imperialtravel_Andijon) va telefon orqali aniq hisob-kitob taqdim etadi.",
      bodyRu:
        'IMPERIYA TRAVEL.UZ предоставляет клиентам точные расчёты и условия через Telegram (@Imperialtravel_Andijon) и телефонную линию.',
      bodyEn:
        'IMPERIYA TRAVEL.UZ confirms live hotel availability and airline schedules directly via Telegram (@Imperialtravel_Andijon) and phone concierge.',
      category: 'announcement',
      imageUrl: '/src/assets/images/dest_dubai_skyline_1796466861141.jpg',
      isPublished: true,
      isDemo: false,
      publishedAt: '2026-12-05',
      updatedAt: '2026-12-05T00:00:00.000Z',
    },
    {
      id: 'news-international-routes',
      slug: 'international-routes-2026',
      titleUz: "26 ta davlat va 364 ta tur katalogi yangilandi",
      titleRu: 'Обновлён каталог 26 стран и 364 туров',
      titleEn: '26 Countries & 364 Tour Packages Catalog Updated',
      summaryUz:
        "BAA, Turkiya, Maldiv orollari, Yevropa va Osiyo mehmonxona pasportlari katalogda jamlandi.",
      summaryRu:
        'В каталоге собраны паспорта отелей ОАЭ, Турции, Мальдив, Европы и Азии.',
      summaryEn:
        'Updated destination passports across 26 countries in the Middle East, Europe, and Asia.',
      bodyUz:
        "Mijozlar saytdan yo'nalish, mehmonxona va sanani tanlab, noyob bron kodi (BK-...) olishlari mumkin.",
      bodyRu:
        'Клиенты могут выбрать направление, отель и даты и получить уникальный код заявки (BK-...).',
      bodyEn:
        'Travelers can browse destinations, shortlist hotels, and receive a tracked BK- booking confirmation reference.',
      category: 'news',
      imageUrl: '/src/assets/images/dest_swiss_alps_1796466862069.jpg',
      isPublished: true,
      isDemo: false,
      publishedAt: '2026-12-05',
      updatedAt: '2026-12-05T00:00:00.000Z',
    },
  ];
}

