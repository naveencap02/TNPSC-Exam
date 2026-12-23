-- ============================================================================
-- TNPSC வெற்றி (TNPSC Vetri) — Baseline Exam Structure Seed
-- NOTE: Only high-level TNPSC exam structures and official unit headings are
-- seeded here, marked is_verified = false until an admin cross-checks with the
-- latest PDF notification on https://www.tnpsc.gov.in.
-- NO fake statistics, NO fake leaderboard users, NO fabricated current affairs,
-- and NO fabricated exam notifications are inserted.
-- ============================================================================

insert into public.exam_categories (
  slug, name_ta, name_en, short_name,
  overview_ta, overview_en,
  eligibility_ta, eligibility_en,
  exam_pattern, subjects, previous_year_papers,
  official_source_url, is_verified, display_order, is_published
) values
(
  'group-1',
  'TNPSC தொகுதி 1 (Group 1)',
  'TNPSC Group 1 (Combined Civil Services Examination - I)',
  'Group 1',
  'துணை ஆட்சியர், துணை காவல் கண்காணிப்பாளர் உள்ளிட்ட உயர்மட்ட தமிழ்நாடு அரசு நிர்வாகப் பணிகளுக்கான மூன்று நிலை தேர்வு (முதல்நிலை, முதன்மை மற்றும் நேர்காணல்). அதிகாரப்பூர்வ அறிவிப்பிற்காக tnpsc.gov.in தளத்தை சரிபார்க்கவும்.',
  'Three-stage recruitment examination (Preliminary, Main, and Interview) for senior Tamil Nadu civil service posts such as Deputy Collector and DSP. Always verify details against the latest notification on tnpsc.gov.in.',
  'அங்கீகரிக்கப்பட்ட பல்கலைக்கழக பட்டம் (இளங்கலை). வயது வரம்பு மற்றும் தளர்வுகளுக்கு சமீபத்திய TNPSC அதிகாரப்பூர்வ அறிவிப்பைப் பார்க்கவும்.',
  'Bachelor''s degree from a recognized university. Refer to the latest official TNPSC notification for exact age limits and category relaxations.',
  '[
    {"stage_ta": "முதல்நிலைத் தேர்வு (Objective - Screening)", "stage_en": "Preliminary Examination (Objective - Screening)", "questions": 200, "marks": 300, "duration_minutes": 180, "details_ta": "பொது அறிவு (பட்டப் படிப்பு தரம்): 175 வினாக்கள், திறனறிவும் மனக்கணக்கு நுண்ணறிவும் (SSLC தரம்): 25 வினாக்கள்.", "details_en": "General Studies (Degree Standard): 175 questions, Aptitude & Mental Ability (SSLC Standard): 25 questions."},
    {"stage_ta": "முதன்மைத் தேர்வு (Descriptive)", "stage_en": "Main Examination (Descriptive)", "questions": null, "marks": 750, "duration_minutes": null, "details_ta": "தாள் I: தமிழ் தகுதித் தேர்வு (100 மதிப்பெண்கள் - தகுதி மட்டும்). தாள் II, III, IV: பொது அறிவு (தலா 250 மதிப்பெண்கள்).", "details_en": "Paper I: Tamil Eligibility Test (100 Marks - Qualifying). Papers II, III, IV: General Studies (250 Marks each)."},
    {"stage_ta": "நேர்காணல்", "stage_en": "Interview / Personality Test", "questions": null, "marks": 100, "duration_minutes": null, "details_ta": "முதன்மைத் தேர்வு மற்றும் நேர்காணல் மதிப்பெண்கள் மட்டுமே இறுதித் தரவரிசைக்கு கணக்கிடப்படும்.", "details_en": "Final merit is determined by Main Examination + Interview marks (850 marks)."}
  ]'::jsonb,
  '[
    {"key": "general_science", "ta": "பொது அறிவியல்", "en": "General Science"},
    {"key": "current_affairs", "ta": "நடப்பு நிகழ்வுகள்", "en": "Current Events"},
    {"key": "indian_geography", "ta": "இந்திய புவியியல்", "en": "Geography of India"},
    {"key": "indian_history", "ta": "இந்திய வரலாறு மற்றும் கலாச்சாரம்", "en": "History & Culture of India"},
    {"key": "indian_polity", "ta": "இந்திய ஆட்சியியல்", "en": "Indian Polity"},
    {"key": "indian_economy", "ta": "இந்தியப் பொருளாதாரம்", "en": "Indian Economy"},
    {"key": "tn_history_culture", "ta": "தமிழ்நாடு வரலாறு, மரபு & வளர்ச்சி நிர்வாகம்", "en": "Tamil Nadu History, Heritage & Development"},
    {"key": "aptitude", "ta": "திறனறிவும் மனக்கணக்கு நுண்ணறிவும்", "en": "Aptitude and Mental Ability"}
  ]'::jsonb,
  '[]'::jsonb,
  'https://www.tnpsc.gov.in',
  false,
  1,
  true
),
(
  'group-2',
  'TNPSC தொகுதி 2 (Group 2)',
  'TNPSC Group 2 (Interview Posts)',
  'Group 2',
  'நேர்காணல் கொண்ட தொகுதி 2 அரசுப் பணிகளுக்கான (CCSE-II) தேர்வு. முதல்நிலைத் தேர்வு, முதன்மைத் தேர்வு மற்றும் நேர்காணல் ஆகிய மூன்று நிலைகளைக் கொண்டது. அதிகாரப்பூர்வ விவரங்களுக்கு tnpsc.gov.in பார்க்கவும்.',
  'Combined Civil Services Examination-II (Interview Posts) comprising Preliminary Examination, Main Examination, and Interview. Verify against the latest official notification on tnpsc.gov.in.',
  'அங்கீகரிக்கப்பட்ட பல்கலைக்கழக பட்டம் (பதவிக்கேற்ப கூடுதல் தகுதிகள் இருக்கலாம்). அதிகாரப்பூர்வ அறிவிப்பைப் பார்க்கவும்.',
  'Bachelor''s degree from a recognized university (post-specific qualifications may apply). Check the latest official notification.',
  '[
    {"stage_ta": "முதல்நிலைத் தேர்வு (Objective)", "stage_en": "Preliminary Examination (Objective)", "questions": 200, "marks": 300, "duration_minutes": 180, "details_ta": "பொது அறிவு: 75, திறனறிவு: 25, பொது தமிழ் / பொது ஆங்கிலம்: 100 வினாக்கள்.", "details_en": "General Studies: 75, Aptitude & Mental Ability: 25, General Tamil / General English: 100 questions."},
    {"stage_ta": "முதன்மைத் தேர்வு", "stage_en": "Main Examination", "questions": null, "marks": 300, "duration_minutes": null, "details_ta": "தாள் I: தமிழ் தகுதித் தேர்வு (100 மதிப்பெண்கள் - தகுதி மட்டும்). தாள் II: பொது அறிவு (300 மதிப்பெண்கள்).", "details_en": "Paper I: Tamil Eligibility Test (100 Marks - Qualifying). Paper II: General Studies (300 Marks)."},
    {"stage_ta": "நேர்காணல்", "stage_en": "Interview", "questions": null, "marks": 40, "duration_minutes": null, "details_ta": "சமீபத்திய அறிவிப்பின்படி நேர்காணல் மதிப்பெண்களை சரிபார்க்கவும்.", "details_en": "Verify interview weightage against the latest official notification."}
  ]'::jsonb,
  '[
    {"key": "tamil_language", "ta": "பொதுத் தமிழ்", "en": "General Tamil"},
    {"key": "general_studies", "ta": "பொது அறிவு", "en": "General Studies"},
    {"key": "general_science", "ta": "பொது அறிவியல்", "en": "General Science"},
    {"key": "indian_history", "ta": "இந்திய வரலாறு", "en": "Indian History"},
    {"key": "indian_polity", "ta": "இந்திய ஆட்சியியல்", "en": "Indian Polity"},
    {"key": "indian_geography", "ta": "இந்திய புவியியல்", "en": "Indian Geography"},
    {"key": "indian_economy", "ta": "இந்தியப் பொருளாதாரம்", "en": "Indian Economy"},
    {"key": "tn_history_culture", "ta": "தமிழ்நாடு வரலாறு மற்றும் பண்பாடு", "en": "Tamil Nadu History and Culture"},
    {"key": "aptitude", "ta": "திறனறிவு", "en": "Aptitude & Mental Ability"},
    {"key": "current_affairs", "ta": "நடப்பு நிகழ்வுகள்", "en": "Current Affairs"}
  ]'::jsonb,
  '[]'::jsonb,
  'https://www.tnpsc.gov.in',
  false,
  2,
  true
),
(
  'group-2a',
  'TNPSC தொகுதி 2A (Group 2A)',
  'TNPSC Group 2A (Non-Interview Posts)',
  'Group 2A',
  'நேர்காணல் இல்லாத தொகுதி 2A அரசுப் பணிகளுக்கான (CCSE-II) தேர்வு. தொகுதி 2-உடன் பொதுவான முதல்நிலைத் தேர்வும், தனி முதன்மைத் தேர்வும் கொண்டது. நேர்காணல் இல்லை.',
  'Combined Civil Services Examination-II (Non-Interview Posts). Shares a common Preliminary Examination with Group 2 followed by a Main Examination without an interview.',
  'அங்கீகரிக்கப்பட்ட பல்கலைக்கழக பட்டம். பதவி வாரியான வயது மற்றும் கல்வித் தகுதிகளுக்கு tnpsc.gov.in அறிவிப்பைப் பார்க்கவும்.',
  'Bachelor''s degree from a recognized university. Verify post-specific eligibility and age criteria at tnpsc.gov.in.',
  '[
    {"stage_ta": "முதல்நிலைத் தேர்வு (Objective)", "stage_en": "Preliminary Examination (Objective)", "questions": 200, "marks": 300, "duration_minutes": 180, "details_ta": "பொது அறிவு: 75, திறனறிவு: 25, பொது தமிழ் / பொது ஆங்கிலம்: 100 வினாக்கள்.", "details_en": "General Studies: 75, Aptitude & Mental Ability: 25, General Tamil / General English: 100 questions."},
    {"stage_ta": "முதன்மைத் தேர்வு (நேர்காணல் இல்லை)", "stage_en": "Main Examination (No Interview)", "questions": null, "marks": 300, "duration_minutes": null, "details_ta": "தாள் I: தமிழ் தகுதித் தேர்வு (தகுதி மட்டும்). தாள் II: பொது அறிவு / சமீபத்திய அறிவிப்பின்படியான தேர்வு முறை (300 மதிப்பெண்கள்).", "details_en": "Paper I: Tamil Eligibility Test (Qualifying). Paper II: General Studies per latest notification (300 Marks)."}
  ]'::jsonb,
  '[
    {"key": "tamil_language", "ta": "பொதுத் தமிழ்", "en": "General Tamil"},
    {"key": "general_studies", "ta": "பொது அறிவு", "en": "General Studies"},
    {"key": "general_science", "ta": "பொது அறிவியல்", "en": "General Science"},
    {"key": "indian_history", "ta": "இந்திய வரலாறு", "en": "Indian History"},
    {"key": "indian_polity", "ta": "இந்திய ஆட்சியியல்", "en": "Indian Polity"},
    {"key": "indian_geography", "ta": "இந்திய புவியியல்", "en": "Indian Geography"},
    {"key": "indian_economy", "ta": "இந்தியப் பொருளாதாரம்", "en": "Indian Economy"},
    {"key": "tn_history_culture", "ta": "தமிழ்நாடு வரலாறு மற்றும் பண்பாடு", "en": "Tamil Nadu History and Culture"},
    {"key": "aptitude", "ta": "திறனறிவு", "en": "Aptitude & Mental Ability"},
    {"key": "current_affairs", "ta": "நடப்பு நிகழ்வுகள்", "en": "Current Affairs"}
  ]'::jsonb,
  '[]'::jsonb,
  'https://www.tnpsc.gov.in',
  false,
  3,
  true
),
(
  'group-4',
  'TNPSC தொகுதி 4 (Group 4)',
  'TNPSC Group 4 (Combined Civil Services Examination - IV)',
  'Group 4',
  'இளநிலை உதவியாளர், தட்டச்சர், சுருக்கெழுத்துத் தட்டச்சர் மற்றும் கிராம நிர்வாக அலுவலர் (VAO) உள்ளிட்ட பணிகளுக்கான ஒரே நிலை எழுத்துத் தேர்வு (நேர்காணல் இல்லை).',
  'Single-stage objective examination (no interview) for posts including Junior Assistant, Typist, Steno-Typist, and Village Administrative Officer (VAO).',
  'குறைந்தபட்ச கல்வித் தகுதி: 10-ஆம் வகுப்பு (SSLC) தேர்ச்சி (தட்டச்சர்/சுருக்கெழுத்தர் போன்ற பதவிகளுக்கு கூடுதல் தகுதிகள் தேவை). சமீபத்திய அறிவிப்பைப் பார்க்கவும்.',
  'Minimum qualification: SSLC (10th standard pass). Additional technical qualifications apply for Typist/Steno-Typist posts. Verify at tnpsc.gov.in.',
  '[
    {"stage_ta": "பகுதி அ: தமிழ் தகுதி மற்றும் மதிப்பீட்டுத் தேர்வு", "stage_en": "Part A: Tamil Eligibility-cum-Scoring Test", "questions": 100, "marks": 150, "duration_minutes": 180, "details_ta": "குறைந்தபட்சம் 40% (60 மதிப்பெண்கள்) பெற்றால் மட்டுமே பகுதி ஆ மற்றும் இ திருத்தப்படும்.", "details_en": "Minimum 40% (60 marks) required for evaluation of Parts B & C."},
    {"stage_ta": "பகுதி ஆ: பொது அறிவு", "stage_en": "Part B: General Studies", "questions": 75, "marks": 112.5, "duration_minutes": null, "details_ta": "SSLC தரம் — அறிவியல், வரலாறு, புவியியல், ஆட்சியியல், பொருளாதாரம், தமிழ்நாடு வரலாறு.", "details_en": "SSLC Standard — Science, History, Geography, Polity, Economy, TN History."},
    {"stage_ta": "பகுதி இ: திறனறிவும் மனக்கணக்கு நுண்ணறிவும்", "stage_en": "Part C: Aptitude & Mental Ability", "questions": 25, "marks": 37.5, "duration_minutes": null, "details_ta": "SSLC தரம் — எண்கணிதம், காரணமறிதல் மற்றும் தர்க்கம்.", "details_en": "SSLC Standard — Arithmetic, Reasoning, and Logic."}
  ]'::jsonb,
  '[
    {"key": "tamil_language", "ta": "தமிழ் மொழி", "en": "Tamil Language"},
    {"key": "general_studies", "ta": "பொது அறிவு", "en": "General Studies"},
    {"key": "general_science", "ta": "பொது அறிவியல்", "en": "General Science"},
    {"key": "indian_history", "ta": "இந்திய வரலாறு", "en": "Indian History"},
    {"key": "indian_polity", "ta": "இந்திய ஆட்சியியல்", "en": "Indian Polity"},
    {"key": "indian_geography", "ta": "இந்திய புவியியல்", "en": "Indian Geography"},
    {"key": "indian_economy", "ta": "இந்தியப் பொருளாதாரம்", "en": "Indian Economy"},
    {"key": "tn_history_culture", "ta": "தமிழ்நாடு வரலாறு மற்றும் பண்பாடு", "en": "Tamil Nadu History and Culture"},
    {"key": "aptitude", "ta": "திறனறிவு", "en": "Aptitude & Mental Ability"},
    {"key": "current_affairs", "ta": "நடப்பு நிகழ்வுகள்", "en": "Current Affairs"}
  ]'::jsonb,
  '[]'::jsonb,
  'https://www.tnpsc.gov.in',
  false,
  4,
  true
)
on conflict (slug) do nothing;

-- Seed high-level official unit headings for Group 4 & Group 1/2/2A (Admin can expand & mark verified)
do $$
declare
  v_exam record;
  v_syllabus_id uuid;
begin
  for v_exam in select id, slug from public.exam_categories loop
    if not exists (select 1 from public.syllabus where exam_category_id = v_exam.id) then
      insert into public.syllabus (exam_category_id, subject_key, subject_ta, subject_en, unit_number, title_ta, title_en, description_ta, description_en, official_source_url, is_verified, display_order)
      values
        (v_exam.id, 'general_science', 'பொது அறிவியல்', 'General Science', 'Unit I', 'பொது அறிவியல்', 'General Science', 'நிர்வாகி tnpsc.gov.in அதிகாரப்பூர்வ PDF உடன் சரிபார்த்து துணைத் தலைப்புகளைச் சேர்க்கவும்.', 'Admin should verify against official tnpsc.gov.in PDF and add sub-topics.', 'https://www.tnpsc.gov.in', false, 1),
        (v_exam.id, 'current_affairs', 'நடப்பு நிகழ்வுகள்', 'Current Affairs', 'Unit II', 'நடப்பு நிகழ்வுகள்', 'Current Events', 'சமீபத்திய அதிகாரப்பூர்வ பாடத்திட்டத்தைப் பார்த்து சரிபார்க்கவும்.', 'Verify against the latest official TNPSC syllabus PDF.', 'https://www.tnpsc.gov.in', false, 2),
        (v_exam.id, 'indian_geography', 'இந்திய புவியியல்', 'Indian Geography', 'Unit III', 'இந்தியாவின் புவியியல்', 'Geography of India', 'சமீபத்திய அதிகாரப்பூர்வ பாடத்திட்டத்தைப் பார்த்து சரிபார்க்கவும்.', 'Verify against the latest official TNPSC syllabus PDF.', 'https://www.tnpsc.gov.in', false, 3),
        (v_exam.id, 'indian_history', 'இந்திய வரலாறு', 'Indian History', 'Unit IV', 'இந்தியாவின் வரலாறும் பண்பாடும்', 'History and Culture of India', 'சமீபத்திய அதிகாரப்பூர்வ பாடத்திட்டத்தைப் பார்த்து சரிபார்க்கவும்.', 'Verify against the latest official TNPSC syllabus PDF.', 'https://www.tnpsc.gov.in', false, 4),
        (v_exam.id, 'indian_polity', 'இந்திய ஆட்சியியல்', 'Indian Polity', 'Unit V', 'இந்திய ஆட்சியியல்', 'Indian Polity', 'சமீபத்திய அதிகாரப்பூர்வ பாடத்திட்டத்தைப் பார்த்து சரிபார்க்கவும்.', 'Verify against the latest official TNPSC syllabus PDF.', 'https://www.tnpsc.gov.in', false, 5),
        (v_exam.id, 'indian_economy', 'இந்தியப் பொருளாதாரம்', 'Indian Economy', 'Unit VI', 'இந்தியப் பொருளாதாரம்', 'Indian Economy', 'சமீபத்திய அதிகாரப்பூர்வ பாடத்திட்டத்தைப் பார்த்து சரிபார்க்கவும்.', 'Verify against the latest official TNPSC syllabus PDF.', 'https://www.tnpsc.gov.in', false, 6),
        (v_exam.id, 'indian_history', 'இந்திய தேசிய இயக்கம்', 'Indian National Movement', 'Unit VII', 'இந்திய தேசிய இயக்கம்', 'Indian National Movement', 'சமீபத்திய அதிகாரப்பூர்வ பாடத்திட்டத்தைப் பார்த்து சரிபார்க்கவும்.', 'Verify against the latest official TNPSC syllabus PDF.', 'https://www.tnpsc.gov.in', false, 7),
        (v_exam.id, 'tn_history_culture', 'தமிழ்நாடு வரலாறு மற்றும் பண்பாடு', 'Tamil Nadu History and Culture', 'Unit VIII & IX', 'தமிழ்நாட்டின் வரலாறு, மரபு, பண்பாடு & வளர்ச்சி நிர்வாகம்', 'History, Culture, Heritage & Development Administration in Tamil Nadu', 'சமீபத்திய அதிகாரப்பூர்வ பாடத்திட்டத்தைப் பார்த்து சரிபார்க்கவும்.', 'Verify against the latest official TNPSC syllabus PDF.', 'https://www.tnpsc.gov.in', false, 8),
        (v_exam.id, 'aptitude', 'திறனறிவு', 'Aptitude and Mental Ability', 'Unit X', 'திறனறிவும் மனக்கணக்கு நுண்ணறிவும்', 'Aptitude and Mental Ability', 'சமீபத்திய அதிகாரப்பூர்வ பாடத்திட்டத்தைப் பார்த்து சரிபார்க்கவும்.', 'Verify against the latest official TNPSC syllabus PDF.', 'https://www.tnpsc.gov.in', false, 9);

      if v_exam.slug in ('group-2', 'group-2a', 'group-4') then
        insert into public.syllabus (exam_category_id, subject_key, subject_ta, subject_en, unit_number, title_ta, title_en, description_ta, description_en, official_source_url, is_verified, display_order)
        values (
          v_exam.id, 'tamil_language', 'தமிழ் மொழி', 'Tamil Language', 'Part A',
          'பொதுத் தமிழ் (தகுதி மற்றும் மதிப்பீட்டுத் தேர்வு)', 'General Tamil (Eligibility-cum-Scoring Test)',
          'இலக்கணம், இலக்கியம், தமிழ் அறிஞர்களும் தமிழ்த் தொண்டும் — tnpsc.gov.in அதிகாரப்பூர்வ PDF-இன் படி சரிபார்க்கவும்.',
          'Grammar, Literature, Tamil Scholars — verify topic breakdown against official tnpsc.gov.in PDF.',
          'https://www.tnpsc.gov.in', false, 0
        );
      end if;
    end if;
  end loop;
end $$;
