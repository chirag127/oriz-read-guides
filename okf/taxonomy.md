---
type: Reference
title: "16-hub taxonomy"
description: "The 16 blog hubs, their categories and subcategories as each hub's lib/taxonomy.ts defines them."
tags: [blog, taxonomy, hubs]
generated: { by: "omp/gemini-4-carbon", at: "2026-12-22T20:00:00Z" }
sources:
  - id: r20
    resource: "Historical repository source oriz-research/2026-12-10/ws-93-decisions-round20.md"
    title: Grill round 20 answers (16 hubs, hub set A, all category sets accepted)
  - id: tax16
    resource: "Historical repository source oriz-research/2026-12-10/blog16/taxonomy.md"
    title: 16-hub taxonomy research (option A, recommended categories)
---

# 16-hub taxonomy

- Hub set A, accepted in grill round 20[^r20]: invest, tax, banking, careers, business, tech, ai, gov, learn,
  health, family, home, food, travel, style, leisure. Each is one repo `oriz-blog-<slug>` and one
  assets-only Worker at `oriz.in/blog/<slug>/`.
- Categories and subcategories come from the research file[^tax16]. The list below is read from each hub's
  `lib/taxonomy.ts` (the source of truth), so it shows what the hubs build today.
- Listing URLs: `/blog/<hub>/<category>/<subcategory>/`. Post URLs: `/blog/<hub>/<slug>/`. Post files:
  `content/<category>/<subcategory>/<slug>.mdx`. `pnpm check:hubs` checks placement against this taxonomy.
- YMYL hubs (primary sources, last-checked date, disclaimer on every post): invest, tax, banking, gov, health.
- Change a category in the hub's `lib/taxonomy.ts` first, then regenerate this note.

## invest (YMYL)

URL `/blog/invest/<category>/<subcategory>/`. 8 categories, 52 subcategories, 92 posts in the snapshot.

- `planning` Financial planning and FIRE: goals-and-asset-allocation, fire, emergency-fund, household-money-system, choosing-an-adviser, estate-ready-finances, kids-and-family-goals
- `mutual-funds` Mutual funds, index funds and ETFs: fund-categories, index-funds-and-etfs, costs-direct-vs-regular, sip-and-portfolio-review, cas-and-xirr, debt-and-liquid-funds, sif-pms-aif, mf-rules-and-updates
- `stocks` Stocks and markets: demat-brokers-and-protection, reading-companies, ipos-buybacks-and-corporate-actions, derivatives-fno, algo-trading-and-apis, market-scams-and-red-flags
- `gold-and-alternatives` Gold, silver, bonds and alternatives: gold, silver, bonds-and-gsecs, reits-and-invits, p2p-lending, unlisted-and-pre-ipo
- `retirement-and-savings` Retirement products and small savings: nps, epf-and-vpf, ppf, small-savings-schemes, ups-and-government-pensions, annuities-and-swp, senior-citizen-income
- `global-investing` Global investing, LRS and NRI money: lrs-and-us-stocks, gift-city-and-ifsc, rsu-and-espp, nri-accounts-and-investing, moving-abroad-and-returning, us-estate-tax-and-ucits, india-vs-world-accounts
- `crypto` Crypto and Web3 (education only): how-crypto-works, vda-tax-and-reporting, global-crypto-rules, stablecoins-and-cbdc, custody-and-security, crypto-scams
- `investor-toolkit` Investor toolkit, data and protection: calculators-explained, nav-and-rates-data, kyc-nomination-and-transmission, complaints-and-investor-protection, finfluencer-and-tip-red-flags

## tax (YMYL)

URL `/blog/tax/<category>/<subcategory>/`. 7 categories, 51 subcategories, 38 posts in the snapshot.

- `income-tax` Income tax: regimes, slabs and salary: new-act-2025, regimes-and-slabs, rebate-and-marginal-relief, salary-and-perquisites, deductions-and-exemptions, house-property, other-income-gifts-clubbing, surcharge-and-high-earners
- `capital-gains` Capital gains and investment tax: equity-and-equity-funds, grandfathering-2018, debt-and-specified-funds, gold-silver-and-sgb, trading-fo-and-intraday, foreign-shares-and-rsus, losses-and-set-off, crypto-vda-tax
- `tds-tcs` TDS, TCS and tax credits: tds-under-new-act, tcs-on-lrs-and-purchases, form-130-and-tds-certificates, ais-tis-26as, form-15g-15h-and-lower-tds, pan-aadhaar-and-higher-tds, tds-on-specific-payments
- `itr-filing` ITR filing, refunds and notices: itr-forms-and-who-files, filing-walkthroughs, due-dates-and-tax-calendar, advance-tax-and-interest, belated-revised-and-updated-returns, e-verification-and-refunds, notices-and-scrutiny, appeals-and-rectification
- `nri-and-cross-border` NRI tax and residency: residential-status-tests, rnor-and-returning-to-india, leaving-india-departure-year, nri-income-in-india, dtaa-trc-and-form-10f, foreign-tax-credit-for-residents, foreign-assets-and-schedule-fa, foreign-pensions-and-rsus-abroad
- `gst-for-individuals` GST for individuals: gst-rates-on-everyday-items, gst-on-services-you-pay, gst-on-housing-and-property, reading-a-gst-invoice, gst-for-freelancers-and-creators
- `global-tax` Global tax and India vs the world: income-tax-by-country, capital-gains-by-country, zero-and-low-tax-countries, vat-and-gst-worldwide, moving-abroad-tax, filing-systems-compared, tax-data-and-rankings

## banking (YMYL)

URL `/blog/banking/<category>/<subcategory>/`. 8 categories, 51 subcategories, 34 posts in the snapshot.

- `accounts-deposits` Bank accounts and deposits: savings-accounts, fixed-recurring-deposits, deposit-safety, nri-accounts, nominations-lockers-joint, unclaimed-dormant
- `upi-payments` UPI and payments: upi, debit-cards, bank-transfers-cheques, bills-wallets-fastag, international-money, fraud-and-disputes
- `loans` Loans and borrowing: home-loans, personal-loans, digital-lending-bnpl, gold-loans, secured-loans, vehicle-loans, education-loans, repayment-recovery
- `credit-score` Credit scores and reports: how-scores-work, reading-your-report, fixing-errors, building-credit, debt-recovery
- `credit-cards` Credit cards: card-rules, rewards-points, fees-lifetime-free, travel-lounges-forex, rupay-upi-cards, card-types, emi-and-bill-payments, devaluations-tracker
- `health-insurance` Health insurance: choosing-a-policy, top-up-super-top-up, senior-citizen-cover, waiting-periods-portability, claims-cashless, group-and-public-cover, critical-illness-and-riders
- `life-insurance` Term and life insurance: term-plans, cover-sizing, riders-and-disability, ulip-endowment, claims-and-disclosure, life-insurance-global
- `general-insurance` Motor, travel, home and other insurance: motor-insurance, travel-insurance, home-insurance, cyber-pet-gadget, buying-and-complaints

## careers

URL `/blog/careers/<category>/<subcategory>/`. 7 categories, 52 subcategories, 45 posts in the snapshot.

- `salary-ctc` Salary, CTC and payslips: ctc-breakup, in-hand-salary, payslip-decoded, epf-and-retirement-in-ctc, gratuity-and-leave-encashment, bonus-and-variable-pay, rsu-esop-espp, appraisals-and-hikes
- `offers-job-change` Offers, negotiation and changing jobs: offer-letters, salary-negotiation, notice-period-and-buyout, relieving-and-full-final, background-verification, counter-offers, two-employers-one-year, startup-vs-big-company-offers
- `workplace-rights` Labour Codes, workplace rights and layoffs: labour-codes, working-hours-and-leave, maternity-paternity-creche, posh-and-harassment, layoffs-and-severance, pip-and-termination, gig-and-fixed-term-workers
- `job-search` Resumes, job search and interviews: resumes, cover-letters-and-linkedin, ats-and-ai-screening, interview-prep, referrals-and-outreach, job-scams-and-fake-offers, job-portals-compared, freshers-and-campus
- `tech-careers` Tech career tracks: levels-and-bands, services-vs-product-vs-gcc, tech-interviews, ic-vs-manager, ai-and-the-engineering-job, certifications, switching-tech-stacks
- `career-growth` Career growth, breaks and independent work: promotions-and-performance, career-switch, career-breaks-and-returns, upskilling, freelance-and-contracting, remote-work, leadership-and-management
- `india-vs-world-pay` India vs world pay and global careers: same-offer-four-countries, us-pay-and-total-comp, uk-and-eu-payslips, working-for-a-foreign-employer-from-india, employer-sponsored-transfers, social-security-agreements, returning-to-india

## business

URL `/blog/business/<category>/<subcategory>/`. 8 categories, 61 subcategories, 31 posts in the snapshot.

- `gst` GST: registration, rates-hsn, returns, input-tax-credit, composition-scheme, reverse-charge, notices-appeals, exports-lut
- `invoicing-payments` Invoicing and payments: tax-invoice, e-invoice, e-way-bill, credit-debit-notes, upi-payment-gateways, foreign-client-payments, late-payments-treds
- `setup-compliance` Setup and compliance: choosing-entity, udyam-msme, licences-registrations, presumptive-tax, tds-for-business, roc-compliance, bookkeeping, hiring-payroll
- `loans-schemes` Loans and schemes: mudra-loans, cgtmse-pmegp, state-msme-schemes, business-credit-cards, gem-tenders, working-capital
- `selling-online` Selling online: amazon-flipkart-meesho, ondc, d2c-website, product-listings-photos, ecommerce-compliance, fssai-bis-labelling, ecommerce-exports, cross-border-d2c
- `startups` Startups: dpiit-recognition, incorporation-founders, fundraising, esop-cap-table, startup-tax-benefits, global-saas, ip-patents-trademarks, data-protection
- `marketing` Marketing: seo-ai-search, local-seo, paid-ads, email-sms, whatsapp-business, analytics-utm, ad-creatives, unit-economics
- `creators` Creators: creator-tax-gst, youtube-monetisation, instagram-short-video, brand-deals-contracts, disclosure-ai-labels, digital-products-courses, newsletters-communities, copyright-music

## tech

URL `/blog/tech/<category>/<subcategory>/`. 8 categories, 56 subcategories, 69 posts in the snapshot.

- `devices-and-apps` Devices and apps: windows, macos, linux, android, iphone-ipad, browsers, troubleshooting, backups-and-migration
- `developer-and-web` Developer and web: terminal-and-shell, git-and-github, web-platform, hosting-and-deploy, apis-and-data-formats, docker-and-homelab
- `phones-and-wearables` Phones and wearables: phones-under-15000, phones-15000-to-30000, phones-30000-to-60000, flagship-phones, smartwatches-and-bands, earbuds-and-headphones, tablets-and-e-readers
- `computers-and-home-tech` Computers and home tech: laptops, monitors, keyboards-mice-peripherals, routers-and-broadband, storage-and-nas, smart-home, power-and-ups
- `smart-buying-india` Smart buying: india-vs-abroad-prices, sale-seasons-and-deals, emi-cards-and-cashback, warranty-and-repair, refurbished-and-resale, e-waste-and-recycling
- `scams-and-fraud` Scams and fraud: upi-and-payment-fraud, impersonation-and-digital-arrest, job-and-investment-scams, phishing-and-fake-apps, sim-swap-and-otp, deepfake-and-voice-scams, reporting-and-recovery
- `privacy-and-security` Privacy and security: passwords-and-passkeys, two-factor-and-recovery, phone-and-pc-hardening, browser-and-dns-privacy, data-rights-and-laws, photo-and-file-metadata, kids-and-family-safety
- `productivity-and-accessibility` Productivity and accessibility: pdf-and-documents, images-and-photos, text-and-writing-tools, govt-form-files, notes-and-knowledge, automation-no-code, accessibility-settings, accessible-design

## ai

URL `/blog/ai/<category>/<subcategory>/`. 8 categories, 55 subcategories, 43 posts in the snapshot.

- `assistants` undefined: chatgpt, gemini, claude, perplexity-and-ai-search, free-and-no-login-ai, ai-for-documents-and-pdfs, comparisons
- `prompts` undefined: prompt-basics, prompts-by-job, image-and-photo-prompts, structured-output-and-json, fact-checking-and-hallucinations, evals-and-benchmarks
- `ai-media` undefined: image-generation, photo-editing-with-ai, background-removal-and-upscaling, video-generation, voice-and-text-to-speech, alt-text-and-accessible-media, deepfakes-labels-and-law
- `coding-agents` undefined: claude-code, ide-agents-cursor-copilot, cli-agents, mcp, agent-config-skills-and-plugins, multi-agent-workflows, reviewing-ai-written-code, agent-safety-and-secrets
- `local-ai` undefined: ollama-lm-studio-llama-cpp, hardware-ram-gpu-and-quantization, browser-ai-webgpu, local-speech-to-text, local-ocr-and-vision, npu-and-copilot-plus-pcs
- `indian-language-ai` undefined: hindi-ai, regional-languages, bhashini-and-government-ai, sarvam-and-indian-models, translation-and-transliteration, voice-ai-in-indian-languages, ai-for-everyday-bharat
- `pricing` undefined: plan-prices-india-vs-world, free-offers-and-telecom-bundles, api-and-token-costs, gst-and-foreign-billing, student-and-team-plans, price-change-log
- `automation` undefined: n8n, zapier-and-make, ai-in-sheets-and-office, whatsapp-and-telegram-bots, browser-automation, ai-apis-and-own-keys, chat-with-your-docs-rag, scheduled-jobs-and-github-actions

## gov (YMYL)

URL `/blog/gov/<category>/<subcategory>/`. 8 categories, 57 subcategories, 37 posts in the snapshot.

- `ids-documents` IDs and documents: aadhaar, pan, passport, voter-id, digilocker-umang, driving-licence-rc, certificates, name-change-affidavits-gazette
- `schemes-benefits` Schemes and benefits: find-eligibility, dbt-payments-kyc, health-schemes, farmers-rural, housing-energy, women-children, seniors-pensions, disability-udid
- `rti-grievances` RTI and grievances: rti-filing, rti-appeals-cic, cpgrams-public-grievances, sector-ombudsmen, municipal-civic-complaints, vigilance-anti-corruption
- `consumer-rights` Consumer rights: consumer-commission-e-jagriti, e-commerce-refunds, banking-fintech-upi, telecom-utilities, real-estate-rera, travel-airlines, insurance-claims
- `everyday-law` Everyday law: police-fir-bnss, cyber-fraud-1930, data-privacy-dpdp, tenancy-rent, property-land-records, wills-succession, marriage-family-law, contracts-notices-courts
- `study-abroad` Study abroad: choose-country-course, admissions-tests, student-visas, costs-loans-scholarships, post-study-work-rights, student-life-abroad
- `visas-immigration` Visas and immigration: tourist-business-visas, work-visas-tech, pr-citizenship-routes, family-dependant-visas, e-visas-travel-authorisations, visa-documents-photos, refusals-appeals
- `nri-life` NRI life: nri-banking-remittance, nri-tax-residency-dtaa, oci-citizenship-renunciation, nri-property-poa, nri-investing-kyc, consular-services-voting, return-to-india

## learn

URL `/blog/learn/<category>/<subcategory>/`. 8 categories, 51 subcategories, 38 posts in the snapshot.

- `exams` Exams and entrance tests: school-boards, engineering-medical-entrance, university-entrance, upsc-and-state-psc, ssc-banking-railways, global-tests, counselling-and-admissions
- `study-skills` Study skills and learning methods: memory-and-spaced-repetition, notes-and-planning, maths-and-reasoning, free-courses-and-moocs, typing-and-digital-skills, learning-science
- `english` English language and tests: grammar-and-usage, vocabulary-and-idioms, speaking-and-pronunciation, writing-and-business-english, english-tests, english-for-interviews-and-work
- `languages` Indian and foreign languages: indian-languages, scripts-and-transliteration, foreign-languages-for-career, language-tests, learning-methods-and-apps, sign-languages
- `science-space` Science and space: space-missions, astronomy-and-skywatching, physics-and-chemistry, biology-and-life-science, earth-and-weather, maths-and-computing-science, science-myths-and-evidence
- `history` History: ancient-india, medieval-india, modern-india-and-freedom-struggle, post-independence-india, world-history, biographies, archaeology-and-heritage
- `culture-festivals` Culture and festivals: festival-calendar, religious-festivals, regional-and-harvest-festivals, national-days-and-observances, classical-arts, traditions-and-customs
- `books-reading` Books and reading: book-lists, nonfiction-ideas, indian-literature, world-classics-and-fiction, reading-methods, libraries-ebooks-audiobooks

## health (YMYL)

URL `/blog/health/<category>/<subcategory>/`. 8 categories, 50 subcategories, 61 posts in the snapshot.

- `conditions-and-prevention` Conditions and prevention: diabetes-and-prediabetes, heart-and-blood-pressure, lungs-air-pollution-and-heat, gut-liver-and-kidneys, infections-and-adult-vaccines, cancer-screening, bones-joints-and-pain
- `nutrition-and-weight` Nutrition and weight: indian-diet-guidelines, protein-and-supplements, weight-loss-and-glp1-drugs, diets-for-conditions, vegetarian-millets-and-plant-based, food-labels-and-additives
- `fitness-and-training` Fitness and training: strength-and-muscle, walking-and-running, home-and-gym-workouts, mobility-and-flexibility, wearables-and-tracking, fitness-for-every-age
- `sports-and-performance` Sports and performance: cricket-and-team-sports, endurance-events, racquet-and-court-sports, sports-injuries-and-recovery, sports-nutrition-and-fuel, sports-policy-and-careers
- `mental-health` Mental health: anxiety-and-depression, adult-adhd-and-neurodiversity, therapy-and-finding-help, stress-burnout-and-work, sleep, addiction-alcohol-and-smoking, crisis-support-and-rights
- `yoga-meditation-and-spirituality` Yoga, meditation and spirituality: yoga-practice, pranayama-and-breathwork, meditation-and-mindfulness, ayurveda-and-ayush-evidence, spiritual-traditions-and-philosophy, purpose-gratitude-and-wellbeing
- `womens-and-mens-health` Women's and men's health: periods-pcos-and-hormones, menopause-and-midlife, anaemia-and-deficiencies, mens-health-and-testosterone, sexual-and-reproductive-health, fertility-and-contraception
- `healthcare-access-and-costs` Healthcare access and costs: government-health-schemes, medicines-generics-and-prices, lab-tests-and-health-checkups, doctors-hospitals-and-second-opinions, digital-health-records-abha, medical-travel-and-health-abroad

## family

URL `/blog/family/<category>/<subcategory>/`. 7 categories, 53 subcategories, 55 posts in the snapshot.

- `family-money-and-paperwork` Family money and paperwork: child-savings-ssy-and-nps-vatsalya, education-funding, couple-finance-and-joint-accounts, family-insurance, wills-nominees-and-estate, family-documents-and-ids, sandwich-generation-budgeting
- `pregnancy-and-baby` Pregnancy and baby: planning-and-fertility, pregnancy-week-by-week, birth-and-hospital-costs, newborn-care, baby-vaccines-and-milestones, feeding-and-sleep, adoption-ivf-and-surrogacy
- `kids-and-teens` Kids and teens: school-boards-and-admissions, school-fees-and-rte, child-health-and-development, special-needs-and-neurodivergence, screen-time-and-online-safety, teens-money-and-driving, home-learning-and-activities, child-ids-and-travel
- `weddings` Weddings: biodata-and-matchmaking, wedding-budget-and-gst, venues-and-vendor-contracts, rituals-by-community, wedding-gold-and-shopping, invitations-and-gifts, marriage-registration, honeymoon-and-destination-weddings
- `relationships-and-marriage` Relationships and marriage: dating-and-matrimonial-site-safety, communication-and-conflict, married-life-and-in-laws, live-in-relationships-and-rights, separation-and-divorce, maintenance-and-custody, blended-and-single-parent-families
- `senior-living-and-caregiving` Senior living and caregiving: senior-income-and-pensions, senior-tax-and-banking, health-insurance-and-vay-vandana, caregiving-for-aging-parents, retirement-homes-and-home-care, senior-rights-and-maintenance-law, scam-and-tech-safety-for-seniors, active-ageing
- `pets` Pets: dogs, cats, adoption-and-breeds, pet-health-and-vaccines, food-and-nutrition, training-and-behaviour, travel-and-relocation, pet-laws-costs-and-insurance

## home

URL `/blog/home/<category>/<subcategory>/`. 8 categories, 59 subcategories, 65 posts in the snapshot.

- `buying-selling` Buying and selling property: home-buying-process, home-loans, stamp-duty-registration, rera-and-builders, resale-and-selling, property-tax-capital-gains, nri-property, property-abroad
- `renting-societies` Renting, PGs and housing societies: rent-agreements, tenant-guides, landlord-guides, pg-and-co-living, housing-societies, redevelopment, moving-house
- `land-records` Land, plots and land records: land-units, land-records-by-state, mutation-and-khata, plots-and-na-conversion, surveys-svamitva-ulpin, land-acquisition, agricultural-land-rules
- `home-improvement` Home improvement, repair and power: renovation-costs, construction-know-how, plumbing-and-waterproofing, electrical-and-inverters, appliances, smart-home, home-safety, pest-control
- `interiors-decor` Interiors, decor and Vastu: interior-design, room-by-room-ideas, small-homes-and-storage, budget-decor, vastu-and-feng-shui, cleaning-and-organising
- `gardening` Gardening: terrace, balcony and kitchen garden: terrace-and-balcony, vegetables-and-herbs, houseplants, flowers-and-ornamentals, soil-and-composting, pests-and-plant-problems, monthly-calendar-by-region
- `farming` Farming, mandi and rural life: farm-schemes, mandi-prices-and-msp, crops-and-crop-care, seeds-fertiliser-soil-health, animal-husbandry-and-dairy, farm-machinery-and-tech, farm-credit-and-crop-insurance, rural-jobs-and-livelihood
- `environment` Environment, energy and climate: air-quality, rooftop-solar-and-energy, water-and-rainwater, waste-and-recycling, heat-floods-and-disasters, green-homes, climate-policy, nature-and-wildlife

## food

URL `/blog/food/<category>/<subcategory>/`. 8 categories, 55 subcategories, 59 posts in the snapshot.

- `technique` Cooking technique: pressure-cooking, tadka-oils-and-fats, spices-and-flavour, rice-grains-and-millets, dals-and-legumes, gravies-and-sauces, scaling-and-conversions, altitude-and-climate
- `indian-regional` Indian regional food: south-indian, north-indian, east-and-northeast, west-indian, festival-foods, street-food-at-home, heritage-and-gi-foods
- `baking` Baking and desserts: bread-and-sourdough, cakes-and-eggless, ovens-otg-air-fryer, flours-and-ingredients, chocolate-and-confectionery, indian-mithai
- `fermentation-and-drinks` Fermentation and drinks: batters-idli-dosa, pickles-and-achaar, curd-paneer-and-dairy, kanji-and-probiotic-drinks, global-ferments-kimchi-kombucha, coffee, tea-and-matcha
- `kitchen-gear` Kitchen gear: cookware-materials, non-stick-and-pfas, pressure-cookers, mixers-and-appliances, knives-and-tools, kitchen-setup-and-storage, bis-marks-and-standards
- `labels-and-safety` Labels and food safety: reading-food-labels, front-of-pack-warnings, additives-ins-e-numbers, allergens, adulteration-tests, storage-and-leftovers, contaminants-and-recalls, organic-and-health-claims
- `everyday-eating` Everyday eating: meal-prep-and-batch-cooking, high-protein-vegetarian, budget-cooking, tiffin-and-kids-meals, diet-styles-veg-vegan-jain, cooking-for-one-and-hostels
- `dining-out` Dining out: service-charge-and-tipping, restaurant-bills-and-gst, food-delivery-apps, restaurant-hygiene-and-licences, food-complaints-and-refunds, dining-abroad-etiquette

## travel

URL `/blog/travel/<category>/<subcategory>/`. 8 categories, 54 subcategories, 62 posts in the snapshot.

- `cars` Cars: new-car-buying, used-cars, electric-cars-and-charging, safety-and-ratings, car-finance, ownership-and-maintenance, selling-and-scrapping, rules-and-registration
- `two-wheelers` Bikes and scooters: buying-a-bike, electric-scooters, helmets-and-riding-gear, maintenance-and-running-costs, used-bikes, motorcycle-touring
- `driving` Driving and roads: fastag-and-tolls, traffic-rules-and-challans, road-safety-and-accidents, cabs-autos-and-bike-taxis, fuel-and-running-costs, road-trips, driving-abroad
- `india-travel` Travel in India: trains-and-irctc, domestic-flights-and-airports, hotels-and-homestays, permits-and-protected-areas, destinations-and-seasons, pilgrimage-travel, adventure-and-trekking
- `international` International travel: visas-and-entry, flights-baggage-and-claims, travel-money-abroad, phones-and-connectivity, customs-and-duty-free, destination-guides-for-indians, visiting-india
- `trip-planning` Trip planning: budget-and-itineraries, solo-and-women-travel, family-and-kids, accessible-travel, wellness-and-slow-travel, packing-and-travel-health
- `travel-rewards` Points and miles: travel-credit-cards, airline-miles, hotel-points, airport-lounges, fuel-cards, deals-and-sales
- `things-to-do` Things to do: concerts-and-festivals, sports-events, tickets-and-refunds, conferences-and-meetups, hosting-events, city-weekends-and-free-things, experiences-and-volunteering

## style

URL `/blog/style/<category>/<subcategory>/`. 8 categories, 52 subcategories, 56 posts in the snapshot.

- `clothing-and-fit` Clothing, fit and fabrics: sizes-and-fit, fabrics-and-labels, care-and-laundry, ethnic-wear, handloom-and-gi, wardrobe-planning, sustainable-and-secondhand
- `accessories` Shoes, bags, watches and accessories: footwear, watches, bags-and-luggage, eyewear-style, belts-wallets-and-small-leather, authentication-and-resale
- `jewellery-and-gold` Jewellery, gold and silver: hallmarking-and-huid, making-charges-and-bills, old-gold-exchange, silver-and-platinum, diamonds-and-gemstones, fashion-and-imitation-jewellery, buying-gold-abroad
- `smart-shopping` Smart shopping, sales and buyer protection: sales-and-festive-deals, cards-and-offer-stacking, returns-and-refunds, dark-patterns-and-fake-reviews, disputes-and-evidence, quick-commerce-and-delivery, cross-border-shopping, subscriptions-and-mandates
- `skincare` Skincare: routines-by-skin-type, sunscreen, actives-explained, body-care, k-beauty-and-global-trends, dupes-and-budget
- `hair-and-makeup` Hair, makeup and nails: hair-care, hair-colour-and-treatments, hair-styling-and-tools, makeup-basics, bridal-and-festive-beauty, nails
- `grooming-and-fragrance` Men's grooming and fragrance: beard-and-shaving, mens-skin-and-hair, fragrance-basics, attar-and-indian-perfumery, fragrance-dupes-and-buying, deodorants-and-hygiene
- `beauty-labels-and-safety` Beauty labels, ingredients and claims: reading-ingredient-lists, cosmetic-rules-india-vs-world, claims-and-greenwashing, influencers-and-ads, expiry-storage-and-patch-tests, fakes-and-imports

## leisure

URL `/blog/leisure/<category>/<subcategory>/`. 8 categories, 59 subcategories, 58 posts in the snapshot.

- `movies-tv` undefined: ott-streaming, movies, web-series-and-tv, regional-cinema, anime-and-manga, cinema-halls, free-and-legal-streaming
- `video-games` undefined: pc-gaming, console-gaming, mobile-gaming, handheld-and-linux, esports, gaming-law-and-safety, retro-and-emulation, accessible-gaming
- `games-and-puzzles` undefined: chess, puzzles, speedcubing, board-games, tabletop-rpg, card-games, quizzing-and-trivia
- `crafts` undefined: knitting-and-crochet, sewing-and-embroidery, pottery-and-clay, paper-crafts-and-journaling, painting-and-drawing, indian-traditional-crafts, resin-and-3d-printing, selling-handmade
- `collecting-and-hobbies` undefined: coins-and-notes, stamps-and-philately, collectibles-and-grading, astronomy-and-stargazing, birding-and-nature, ham-radio, electronics-and-maker
- `photography` undefined: cameras-and-gear, phone-photography, techniques, editing-and-raw, video-and-filmmaking, drones, film-photography, photo-rights-and-ai
- `music` undefined: learning-instruments, indian-classical, music-theory, home-studio-and-production, headphones-and-audio, music-streaming-and-podcasts, music-rights-and-releasing
- `design-and-art` undefined: colour, typography-and-fonts, graphic-design-tools, print-and-posters, information-design, digital-art-and-illustration, design-rights

[^r20]: Grill round 20 answers, section C.
[^tax16]: 16-hub taxonomy research, option A.
