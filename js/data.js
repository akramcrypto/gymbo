/* قاعة — data */
window.DATA = {
  muscles: [
    {
      id: "chest", ar: "الصدر", fr: "Pectoraux", img: "assets/img/chest.jpg",
      desc: "أكبر عضلة فالنص العلوي. كتحتاج ديفلوپي (بزاف) وفتح (شوية) باش تجي كاملة.",
      machines: [
        { img: "assets/img/ex/chest-1.jpg", ar: "ديفلوپي كوشي بالبار", fr: "Développé couché", sets: "4 × 8-10", level: "متوسط",
          steps: ["تمدّد على البنش، الرجلين مثبتين فالأرض والظهر لاصق.", "قبض البار بعرض الأكتاف شوية عريض، وطيّحه حتى الصدر.", "دفع بلا ما تحرك الكتاف، وزفير فالطلعة."],
          tip: "إلا حسّيت بالكتاف كتوجع، نقّص من عرض القبض وردّ الكتاف للور." },
        { img: "assets/img/ex/chest-2.jpg", ar: "ديفلوپي بالألطير", fr: "Développé haltères", sets: "4 × 10-12", level: "مبتدئ",
          steps: ["قعد على البنش والألطير فجنبيك على مستوى الصدر.", "طلع بجوج حتى فوق، بلا ما يتلاقاو.", "نزّل بشوية وتحكم فالحركة."],
          tip: "الحركة الحرة كتصلح للتوازن، ولكن خاصك وزن أقل من البار." },
        { img: "assets/img/ex/chest-3.jpg", ar: "بيك ديك", fr: "Pec Deck", sets: "3 × 12-15", level: "مبتدئ",
          steps: ["قعد وظهرك لاصق فالظهرية.", "ضمّ الذراعين قدّامك بشوية بطيء.", "رجع بشوية حتى تحس بالشد فالصدر."],
          tip: "ما ترفعش الكتاف، خليهوم مرخيين ومضغوطين للور." },
        { img: "assets/img/ex/chest-4.jpg", ar: "كابل كروس", fr: "Câble croisé", sets: "3 × 12-15", level: "متوسط",
          steps: ["وقف فالوسط والقبضات فالأعلى.", "جبد بجوج لتحت وقدّام، كأنك كتحضن شي حد.", "وقف ثانية فالآخر ورجع بشوية."],
          tip: "الشد المستمر هو اللي كيعطي النتيجة، ماشي الوزن." },
        { img: "assets/img/ex/chest-5.jpg", ar: "پومپ", fr: "Pompes", sets: "3 × ما تقدر", level: "مبتدئ",
          steps: ["اليدين تحت الكتاف، الجسم خط مستقيم.", "نزّل حتى يقرب الصدر من الأرض.", "طلع بلا ما ترفع الحوض."],
          tip: "إلا ولّات ساهلة، رفع الرجلين على شي بلاصة عالية." }
      ]
    },
    {
      id: "back", ar: "الظهر", fr: "Dos", img: "assets/img/back.jpg",
      desc: "الظهر هو اللي كيعطيك الشكل V. بزاف ديال الناس كيخدموه بالدراع، وهو خاصو يتجبد من الكتف.",
      machines: [
        { img: "assets/img/ex/back-1.jpg", ar: "تيراج فيرتيكال", fr: "Tirage vertical", sets: "4 × 10-12", level: "مبتدئ",
          steps: ["قعد وثبّت الركب تحت الوسادة.", "قبض عريض، وجبد البار حتى الصدر العلوي.", "رجع بشوية والأكتاف طالعين."],
          tip: "تخيّل أنك كتجبد بالمرافق ماشي باليدين." },
        { img: "assets/img/ex/back-2.jpg", ar: "تيراج أوشو", fr: "Tirage horizontal", sets: "4 × 10-12", level: "مبتدئ",
          steps: ["قعد، الرجلين مثبتين والصدر مرفوع.", "جبد القبضة للبطن مع ضم الكتاف.", "رجع بلا ما تقوّس الظهر."],
          tip: "ما تهزّش جسمك للور، الحركة كتكون من الدراع." },
        { img: "assets/img/ex/back-3.jpg", ar: "تراكسيون", fr: "Tractions", sets: "4 × 6-8", level: "متقدم",
          steps: ["تعلق بالقبض العريض.", "جبد جسمك حتى الذقن فوق البار.", "نزّل بشوية وتحكم."],
          tip: "إلا ما كملتيش، استعمل الباند ولا الآلة المساعدة." },
        { img: "assets/img/ex/back-4.jpg", ar: "رامي بالبار", fr: "Rowing barre", sets: "4 × 8-10", level: "متوسط",
          steps: ["دير ظهرك مستقيم والبار فاليدين.", "جبد البار للبطن وأنت مطيّح شوية.", "نزّل بشوية بلا ما تحرك الوسط."],
          tip: "الظهر ديما مستقيم. إلا تقوّس، الوزن كبير عليك." },
        { img: "assets/img/ex/back-5.jpg", ar: "سوليي دو تير", fr: "Soulevé de terre", sets: "4 × 5-6", level: "متقدم",
          steps: ["وقف والبار حدّ الرجلين، الظهر مستقيم.", "طلع بالرجلين والظهر بجوج فمرة وحدة.", "نزّل البار بنفس المسار."],
          tip: "تقنية قبل الوزن. إلا كنت مبتدئ، بدا بالوزن الخفيف ولا بالحديد العالي." }
      ]
    },
    {
      id: "shoulders", ar: "الأكتاف", fr: "Épaules", img: "assets/img/shoulders.jpg",
      desc: "الأكتاف كيعطيوك العرض. خاصهم وزن متوسط وتكرارات عالية، ماشي وزن كبير.",
      machines: [
        { img: "assets/img/ex/sh-1.jpg", ar: "ديفلوپي ميليتير", fr: "Développé militaire", sets: "4 × 8-10", level: "متوسط",
          steps: ["قعد ولا وقف، البار على مستوى الذقن.", "طلع البار فوق الراس بلا ما تقوّس الظهر.", "نزّل حتى الذقن بشوية."],
          tip: "شدّ الحوض والوسط باش ما تعوّضش بالظهر." },
        { img: "assets/img/ex/sh-2.jpg", ar: "ليفي لاتيرال", fr: "Élévations latérales", sets: "4 × 12-15", level: "مبتدئ",
          steps: ["وقف والألطير فجنبيك.", "طلع حتى مستوى الكتف، الكوع شوية مثني.", "نزّل بشوية بلا ما ترمي."],
          tip: "الوزن الخفيف كيعطي كتف أحسن من الوزن الكبير." },
        { img: "assets/img/ex/sh-3.jpg", ar: "أواز", fr: "Oiseau (élévations buste penché)", sets: "3 × 12-15", level: "متوسط",
          steps: ["طيّح جسمك قدّامك والظهر مستقيم.", "فتح الذراعين للجنب حتى مستوى الكتف.", "رجع بشوية."],
          tip: "هاد التمرين للكتف من ور، وهي اللي كتعطي الشكل المدوّر." },
        { img: "assets/img/ex/sh-4.jpg", ar: "تيراج مونطون", fr: "Tirage menton", sets: "3 × 12", level: "متوسط",
          steps: ["قبض متوسط على البار ولا الكابل.", "جبد لفوق حتى الذقن، المرافق طالعين.", "نزّل بشوية."],
          tip: "ما ترفعش الكتف للأذن، الحركة من المرافق." }
      ]
    },
    {
      id: "biceps", ar: "البايسبس", fr: "Biceps", img: "assets/img/biceps.jpg",
      desc: "الدراع قدّام. ساهل يتدرّب ولكن ساهل حتى تغش فيه بالمرجحة.",
      machines: [
        { img: "assets/img/ex/bi-1.jpg", ar: "كيرل بالبار", fr: "Curl barre", sets: "4 × 10-12", level: "مبتدئ",
          steps: ["وقف والبار فاليدين، المرافق حدّ الجسم.", "طلع البار حتى الصدر بلا ما تحرك الكوع.", "نزّل بشوية وبطء."],
          tip: "إلا كنت كتهز جسمك، الوزن كبير. نقّصو." },
        { img: "assets/img/ex/bi-2.jpg", ar: "كيرل بالألطير", fr: "Curl haltères", sets: "4 × 10-12", level: "مبتدئ",
          steps: ["قعد ولا وقف، الألطير فجنبيك.", "طلع ولف المعصم شوية للداخل.", "نزّل بشوية."],
          tip: "التبديل بين اليدين كيخليك تركز على كل دراع." },
        { img: "assets/img/ex/bi-3.jpg", ar: "كيرل مارتو", fr: "Curl marteau", sets: "3 × 12", level: "مبتدئ",
          steps: ["قبض محايد (كأنك شديت طرق).", "طلع حتى الصدر.", "نزّل بشوية."],
          tip: "كيخدم حتى الساعد، وهاداك اللي كيبان فالدراع." },
        { img: "assets/img/ex/bi-4.jpg", ar: "كيرل على البنش", fr: "Curl Larry Scott", sets: "3 × 10", level: "متوسط",
          steps: ["حط الذراع على البنش المائل.", "طلع البار بلا ما ترفع الكوع.", "نزّل حتى الآخر بشوية."],
          tip: "البنش كيمنع المرجحة، فكتحس بالعضلة بوحدها." },
        { img: "assets/img/ex/bi-5.jpg", ar: "كيرل بالكابل", fr: "Curl câble", sets: "3 × 15", level: "مبتدئ",
          steps: ["وقف قدّام الكابل السفلي.", "طلع القبضة حتى الصدر.", "رجع بشوية والشد باقي."],
          tip: "مزيان فالآخر ديال الحصة باش تصفّي العضلة." }
      ]
    },
    {
      id: "triceps", ar: "الترايسبس", fr: "Triceps", img: "assets/img/triceps.jpg",
      desc: "تلتين الدراع. إلا بغيتي دراع عريض، هنا كاينة النتيجة.",
      machines: [
        { img: "assets/img/ex/tri-1.jpg", ar: "پوليه (pushdown)", fr: "Pushdown câble", sets: "4 × 12-15", level: "مبتدئ",
          steps: ["وقف قدّام الكابل العلوي، المرافق حدّ الجسم.", "دفع القبضة لتحت حتى تفرد الدراع.", "رجع بشوية بلا ما تتحرك الكتاف."],
          tip: "المرافق ثابتين، غير الساعد كيتحرك." },
        { img: "assets/img/ex/tri-2.jpg", ar: "بار أو فرون", fr: "Barre au front", sets: "3 × 10-12", level: "متوسط",
          steps: ["تمدّد على البنش والبار فوق الصدر.", "طيّح البار للجبهة بثني الكوع.", "فرد الدراع بالرجوع."],
          tip: "خفّف الوزن فالأول حتى تتعوّد على المسار." },
        { img: "assets/img/ex/tri-3.jpg", ar: "ديپس", fr: "Dips", sets: "3 × 8-12", level: "متقدم",
          steps: ["تعلق على البار المتوازي.", "نزّل جسمك حتى يولي الكوع 90 درجة.", "طلع بلا ما تهز الكتاف."],
          tip: "إلا حسّيت بوجع فالكتف، حدّد العمق." },
        { img: "assets/img/ex/tri-4.jpg", ar: "كيك باك", fr: "Kickback", sets: "3 × 12-15", level: "متوسط",
          steps: ["طيّح جسمك، الدراع حدّ الجسم.", "فرد الدراع للور حتى الآخر.", "رجع بشوية."],
          tip: "وزن خفيف بزاف كافي، العضلة كتحس بالشد." }
      ]
    },
    {
      id: "legs", ar: "الأرجل", fr: "Jambes", img: "assets/img/legs.jpg",
      desc: "نص الجسم. الحصة ديال الرجل صعيبة، ولكن هي اللي كتعطي القوة الحقيقية.",
      machines: [
        { img: "assets/img/ex/leg-1.jpg", ar: "سكوات بالبار", fr: "Squat", sets: "4 × 8-10", level: "متوسط",
          steps: ["البار على الكتاف، الرجلين بعرض الأكتاف.", "نزّل كأنك كتقعد على كرسي، الصدر مرفوع.", "طلع بالكعب والوسط مشدود."],
          tip: "الركبة كتمشي فاتجاه الصباع، ماشي للداخل." },
        { img: "assets/img/ex/leg-2.jpg", ar: "بريس آكيس", fr: "Presse à cuisses", sets: "4 × 10-12", level: "مبتدئ",
          steps: ["قعد فالآلة والرجلين على البلاطو.", "دفع البلاطو بلا ما تفرد الركبة 100%.", "رجع بشوية حتى 90 درجة."],
          tip: "ما ترفعش الحوض من الكرسي، الظهر لاصق." },
        { img: "assets/img/ex/leg-3.jpg", ar: "لوج إكستانسيون", fr: "Leg extension", sets: "3 × 12-15", level: "مبتدئ",
          steps: ["قعد والوسادة على الكعب.", "فرد الرجل حتى فوق.", "نزّل بشوية بلا ما ترمي."],
          tip: "مزيان للتسخين ولا للتصفية فآخر الحصة." },
        { img: "assets/img/ex/leg-4.jpg", ar: "لوج كيرل", fr: "Leg curl", sets: "3 × 12-15", level: "مبتدئ",
          steps: ["تمدّد على بطنك ولا قعد فالآلة.", "جبد الكعب للور حتى قريب الفخذ.", "رجع بشوية."],
          tip: "الجزء الخلفي ديال الرجل كيتنسى دايماً، وهو مهم للركبة." },
        { img: "assets/img/ex/leg-5.jpg", ar: "فونت", fr: "Fentes", sets: "3 × 10 لكل رجل", level: "متوسط",
          steps: ["خطوة كبيرة للقدّام.", "نزّل حتى تقرب الركبة من الأرض.", "طلع وبدّل الرجل."],
          tip: "إلا كان التوازن صعيب، تسند على شي بلاصة." }
      ]
    },
    {
      id: "glutes", ar: "الجلوتيس", fr: "Fessiers", img: "assets/img/glutes.jpg",
      desc: "أقوى عضلة فالجسم، وهي اللي كتعطي القوة فالسكوات والجري.",
      machines: [
        { img: "assets/img/ex/gl-1.jpg", ar: "هيپ ثراست", fr: "Hip thrust", sets: "4 × 10-12", level: "متوسط",
          steps: ["ظهرك على البنش والبار فوق الحوض.", "طلع الحوض حتى يولي الجسم خط مستقيم.", "نزّل بشوية."],
          tip: "شدّ الجلوتيس ثانية فالأعلى قبل ما تنزل." },
        { img: "assets/img/ex/gl-2.jpg", ar: "سكوات بلغاري", fr: "Squat bulgare", sets: "3 × 10 لكل رجل", level: "متقدم",
          steps: ["حط رجل وحدة على البنش من ور.", "نزّل بالرجل اللي قدّام حتى 90 درجة.", "طلع بالكعب."],
          tip: "خطوة صغيرة كتخلي الشغل أكثر فالجلوتيس." },
        { img: "assets/img/ex/gl-3.jpg", ar: "كيك باك بالكابل", fr: "Kickback câble", sets: "3 × 15", level: "مبتدئ",
          steps: ["تعلق الكابل فالكعب.", "دفع الرجل للور بلا ما تقوّس الظهر.", "رجع بشوية."],
          tip: "حركة صغيرة، ما تحتاجش وزن كبير." },
        { img: "assets/img/ex/gl-4.jpg", ar: "أبدوكسيون", fr: "Abduction", sets: "3 × 15-20", level: "مبتدئ",
          steps: ["قعد فالآلة والوسادات على الجناب.", "فتح الرجلين للجنب.", "رجع بشوية."],
          tip: "مزيان للجنب ديال الجلوتيس، اللي كيعطي الشكل." }
      ]
    },
    {
      id: "abs", ar: "البطن", fr: "Abdos", img: "assets/img/abs.jpg",
      desc: "البطن كيتصنع فالمطبخ وكيتقوّى فالقاعة. ما كاينش تمرين كيحرق الدهون بوحدو.",
      machines: [
        { img: "assets/img/ex/ab-1.jpg", ar: "كرونش", fr: "Crunch", sets: "3 × 15-20", level: "مبتدئ",
          steps: ["تمدّد، الرجلين مثنيين.", "طلع الكتاف من الأرض بالبطن ماشي بالرقبة.", "نزّل بشوية."],
          tip: "إلا حسّيت بالرقبة، حط يديك على الصدر ماشي فالراس." },
        { img: "assets/img/ex/ab-2.jpg", ar: "ريلاڤي دو جامب", fr: "Relevé de jambes", sets: "3 × 12-15", level: "متوسط",
          steps: ["تعلق فالبار ولا تمدّد.", "طلع الرجلين حتى 90 درجة.", "نزّل بشوية بلا ما تتأرجح."],
          tip: "الجزء السفلي ديال البطن كيخدم هنا." },
        { img: "assets/img/ex/ab-3.jpg", ar: "پلانك", fr: "Planche (gainage)", sets: "3 × 30-60 ثانية", level: "مبتدئ",
          steps: ["ارتكز على المرافق والصباع.", "الجسم خط مستقيم، الحوض مشدود.", "تنفّس عادي وحافظ على الوضعية."],
          tip: "الجودة قبل المدة. 30 ثانية صح أحسن من دقيقة معوجة." },
        { img: "assets/img/ex/ab-4.jpg", ar: "روتاسيون روسي", fr: "Rotation russe", sets: "3 × 20", level: "متوسط",
          steps: ["قعد والحوض مرفوع شوية.", "دوّر الجذع يمين ويسار.", "خلي البطن مشدود."],
          tip: "الحركة كتكون من الوسط، ماشي من اليدين." }
      ]
    },
    {
      id: "cardio", ar: "الكارديو", fr: "Cardio", img: "assets/img/cardio.jpg",
      desc: "ماشي غير حرق. الكارديو كيحسّن التنفس والراحة، وكتحتاجه فالحصص الطويلة.",
      machines: [
        { img: "assets/img/ex/ca-1.jpg", ar: "تابي رولان", fr: "Tapis de course", sets: "20-30 دقيقة", level: "مبتدئ",
          steps: ["بدا بمشي 3 دقايق للتسخين.", "زيد السرعة بالتدريج.", "نزّل السرعة فآخر 3 دقايق."],
          tip: "ما تشدش فالمقابض، خلي ذراعيك يتحركو." },
        { img: "assets/img/ex/ca-2.jpg", ar: "ڤيلو", fr: "Vélo", sets: "20-40 دقيقة", level: "مبتدئ",
          steps: ["ضبط الكرسي على مستوى الورك.", "بدا بمقاومة خفيفة.", "بدّل المقاومة كل 5 دقايق."],
          tip: "الركبة خاصها تكون شوية مثنية فالأسفل." },
        { img: null, ar: "رامور", fr: "Rameur", sets: "15-20 دقيقة", level: "متوسط",
          steps: ["دفع بالرجلين أولا، من بعد جبد بالدراع.", "رجع بالعكس: دراع، من بعد رجلين.", "حافظ على إيقاع ثابت."],
          tip: "60% من القوة كتجي من الرجلين." },
        { img: "assets/img/ex/ca-4.jpg", ar: "هيت", fr: "HIIT", sets: "8 × 30 ثانية", level: "متقدم",
          steps: ["30 ثانية بسرعة قصوى، 30 ثانية راحة.", "كرّر 8 مرات.", "سخّن قبل ب5 دقايق."],
          tip: "ما تديرش هيت كل يوم، جوج مرات فالأسبوع كافيين." }
      ]
    }
  ],

  recipes: [
    { id: "r1", type: "pre", name: "شوفان بالموز والعسل", img: "assets/img/pre-oats.jpg", when: "قبل الحصة بساعتين",
      kcal: 380, protein: 14, carbs: 58, fat: 9,
      ingredients: ["60 غ شوفان", "حليب ولا ماء", "موزة", "ملعقة عسل", "قرفة"],
      steps: ["طيَّب الشوفان فالحليب 4 دقايق.", "زيد الموز مقطّع والعسل والقرفة.", "خليه 10 دقايق يرتاح قبل ما تاكل."],
      tip: "الكارب المعقّد كيعطيك الطاقة على طول الحصة." },
    { id: "r2", type: "pre", name: "خبز كامل، بيض وأفوكادو", img: "assets/img/pre-eggs.jpg", when: "قبل الحصة بساعة ونص",
      kcal: 420, protein: 20, carbs: 32, fat: 22,
      ingredients: ["جوج بيضات", "زوج شرائح خبز كامل", "نص أفوكادو", "زيت زيتون", "فلفل أسود"],
      steps: ["سلق البيض ولا اقلّيه بزيت الزيتون.", "حمّص الخبز وحط الأفوكادو.", "زيد البيض والفلفل."],
      tip: "الدهون الصحية كتعطي طاقة طويلة، ولكن ما تكثرش منها قبل الحصة." },
    { id: "r3", type: "pre", name: "سموذي التمر والحليب", img: "assets/img/pre-smoothie.jpg", when: "قبل الحصة بساعة",
      kcal: 290, protein: 12, carbs: 45, fat: 6,
      ingredients: ["3 حبات تمر", "كاس حليب", "ملعقة شوفان", "موزة صغيرة", "قرفة"],
      steps: ["خلّط كلشي فالخلاط.", "إلا كان خفيف بزاف، زيد شوفان.", "شربو 45 دقيقة قبل الحصة."],
      tip: "سريع وساهل إلا كنت خارج الدار." },
    { id: "r4", type: "pre", name: "شوفان بالتوت واللوز", img: "assets/img/pre-berries.jpg", when: "قبل الحصة بساعتين",
      kcal: 350, protein: 13, carbs: 48, fat: 11,
      ingredients: ["50 غ شوفان", "حفنة توت", "10 حبات لوز", "زبادي طبيعي", "عسل"],
      steps: ["خلّط الشوفان مع الزبادي.", "زيد التوت واللوز فوق.", "خليه فالثلاجة overnight ولا كول دغيا."],
      tip: "التوت فيه مضادات أكسدة، والزبادي كيسهل الهضم." },
    { id: "r5", type: "pre", name: "بيض بالخبز والجبن", img: "assets/img/pre-flatbread.jpg", when: "قبل الحصة بساعة ونص",
      kcal: 400, protein: 22, carbs: 35, fat: 18,
      ingredients: ["3 بيضات", "خبز كامل", "شوية جبن", "طماطم", "زعتر"],
      steps: ["اقلي البيض مع الطماطم.", "حط الخبز تحت والجبن فوق.", "زيد الزعتر والفلفل."],
      tip: "إلا كنت كتوجع فالمعدة، خفّف الجبن." },
    { id: "r6", type: "post", name: "دجاج مشوي مع أرز", img: "assets/img/post-chicken.jpg", when: "فأول ساعة من بعد الحصة",
      kcal: 520, protein: 45, carbs: 55, fat: 10,
      ingredients: ["150 غ دجاج", "80 غ أرز", "خضرة", "زيت زيتون", "ليمون"],
      steps: ["مشّح الدجاج بالليمون والبهارات.", "طيّب الأرز.", "جمع كلشي فطبق واحد مع الخضرة."],
      tip: "البروتين + الكارب من بعد الحصة هو اللي كيعمّر العضلة." },
    { id: "r7", type: "post", name: "سلمون مع بطاطا", img: "assets/img/post-salmon.jpg", when: "من بعد الحصة",
      kcal: 480, protein: 38, carbs: 30, fat: 22,
      ingredients: ["150 غ سلمون", "بطاطا مسلوقة", "ليمون", "زيت زيتون", "شبت"],
      steps: ["طيّب السلمون فالفرن 15 دقيقة.", "سلق البطاطا.", "زيد الليمون والشبت."],
      tip: "أوميغا 3 كيساعد الراحة والالتهاب." },
    { id: "r8", type: "post", name: "سلطة دجاج كاملة", img: "assets/img/post-salad.jpg", when: "من بعد الحصة",
      kcal: 420, protein: 40, carbs: 18, fat: 20,
      ingredients: ["120 غ دجاج", "خس", "طماطم", "خيار", "زيت زيتون وليمون"],
      steps: ["قطّع الخضرة.", "زيد الدجاج المشوي.", "دير الصلصة: زيت زيتون، ليمون، ملح."],
      tip: "خفيفة على المعدة من بعد حصة صعيبة." },
    { id: "r9", type: "post", name: "طاجين دجاج خفيف", img: "assets/img/post-tagine.jpg", when: "من بعد الحصة بساعة",
      kcal: 560, protein: 42, carbs: 40, fat: 20,
      ingredients: ["دجاج", "بصل", "طماطم", "زيتون", "بهارات", "شوية خبز"],
      steps: ["حمّر الدجاج مع البصل.", "زيد الطماطم والبهارات والماء.", "خليه يطيب 35 دقيقة."],
      tip: "طاجين دارج وكيعطي بروتين بزاف. غير ما تكثرش الخبز." },
    { id: "r10", type: "post", name: "حوت مشوي مع خضرة", img: "assets/img/post-fish.jpg", when: "من بعد الحصة",
      kcal: 390, protein: 36, carbs: 22, fat: 16,
      ingredients: ["150 غ حوت", "كوسة", "جزر", "ليمون", "كمون"],
      steps: ["حط الحوت فالفرن مع الليمون والكمون.", "شوّح الخضرة.", "كلّه سخون."],
      tip: "الحوت كيهضم بسرعة، مزيان إلا كانت الحصة عشية." },
    { id: "r11", type: "post", name: "طاجين بالخضرة والحمص", img: "assets/img/post-tagine2.jpg", when: "من بعد الحصة",
      kcal: 450, protein: 22, carbs: 52, fat: 14,
      ingredients: ["حمص", "جزر", "كوسة", "بصل", "طماطم", "زيت زيتون"],
      steps: ["قلي البصل والطماطم.", "زيد الحمص والخضرة والماء.", "خليه يطيب 25 دقيقة."],
      tip: "اختيار نباتي، زيد معاه شوية عدس باش يطلع البروتين." }
  ],

  tracks: [
    { title: "Deep Haze", artist: "Kevin MacLeod", file: "assets/audio/deep_haze.mp3", img: "assets/img/alt1.jpg" },
    { title: "Electro Cabello", artist: "Kevin MacLeod", file: "assets/audio/electro_cabello.mp3", img: "assets/img/dumbbells.jpg" },
    { title: "Take the Lead", artist: "Kevin MacLeod", file: "assets/audio/take_the_lead.mp3", img: "assets/img/alt2.jpg" },
    { title: "Voltaic", artist: "Kevin MacLeod", file: "assets/audio/voltaic.mp3", img: "assets/img/hero.jpg" },
    { title: "Rocket Power", artist: "Kevin MacLeod", file: "assets/audio/rocket_power.mp3", img: "assets/img/cardio.jpg" }
  ],

  days: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
  daysShort: ["حد", "اثن", "ثلا", "أرب", "خمي", "جمع", "سبت"]
};


/* exercise image credits */
window.EX_CREDITS = {
 "chest-1": {
  "exercise": "Bench Press",
  "license": "CC-BY-SA 4.0",
  "author": "Everkinetic",
  "source": "https://wger.de/de/exercise/73",
  "file": "assets/img/ex/chest-1.jpg"
 },
 "chest-2": {
  "exercise": "Dumbbell Bench Press",
  "license": "CC BY-SA 3.0",
  "author": "Everkinetic",
  "source": "https://commons.wikimedia.org/wiki/File:Dumbbell-bench-press-1.png",
  "file": "assets/img/ex/chest-2.jpg"
 },
 "chest-3": {
  "exercise": "Butterfly",
  "license": "CC-BY-SA 4.0",
  "author": "Everkinetic",
  "source": "https://wger.de/de/exercise/135",
  "file": "assets/img/ex/chest-3.jpg"
 },
 "chest-4": {
  "exercise": "Fly With Cable",
  "license": "CC-BY-SA 3.0",
  "author": "",
  "source": "https://wger.de/de/exercise/237",
  "file": "assets/img/ex/chest-4.jpg"
 },
 "chest-5": {
  "exercise": "Weighted push-ups",
  "license": "CC-BY-SA 3.0",
  "author": "nishant0712",
  "source": "https://wger.de/de/exercise/1902",
  "file": "assets/img/ex/chest-5.jpg"
 },
 "back-1": {
  "exercise": "Close-grip supinated lat pulldown",
  "license": "CC-BY-SA 3.0",
  "author": "Franpol",
  "source": "https://wger.de/de/exercise/1127",
  "file": "assets/img/ex/back-1.jpg"
 },
 "back-2": {
  "exercise": "Rowing seated, narrow grip",
  "license": "CC-BY-SA 3.0",
  "author": "",
  "source": "https://wger.de/de/exercise/512",
  "file": "assets/img/ex/back-2.jpg"
 },
 "back-3": {
  "exercise": "Pull-ups",
  "license": "CC-BY-SA 3.0",
  "author": "Imobard",
  "source": "https://wger.de/de/exercise/475",
  "file": "assets/img/ex/back-3.jpg"
 },
 "back-4": {
  "exercise": "Bent Over Rowing",
  "license": "CC-BY-SA 4.0",
  "author": "Everkinetic",
  "source": "https://wger.de/de/exercise/83",
  "file": "assets/img/ex/back-4.jpg"
 },
 "back-5": {
  "exercise": "Deadlifts",
  "license": "CC-BY-SA 3.0",
  "author": "philip",
  "source": "https://wger.de/de/exercise/184",
  "file": "assets/img/ex/back-5.jpg"
 },
 "sh-1": {
  "exercise": "Shoulder Press, Barbell",
  "license": "CC-BY-SA 4.0",
  "author": "Everkinetic",
  "source": "https://wger.de/de/exercise/566",
  "file": "assets/img/ex/sh-1.jpg"
 },
 "sh-2": {
  "exercise": "Lateral Raises",
  "license": "CC-BY-SA 4.0",
  "author": "Everkinetic",
  "source": "https://wger.de/de/exercise/348",
  "file": "assets/img/ex/sh-2.jpg"
 },
 "sh-3": {
  "exercise": "Rear Delt Raises",
  "license": "CC-BY-SA 3.0",
  "author": "cshep442",
  "source": "https://wger.de/de/exercise/487",
  "file": "assets/img/ex/sh-3.jpg"
 },
 "sh-4": {
  "exercise": "Upright Row, SZ-bar",
  "license": "CC-BY-SA 3.0",
  "author": "",
  "source": "https://wger.de/de/exercise/693",
  "file": "assets/img/ex/sh-4.jpg"
 },
 "bi-1": {
  "exercise": "Biceps Curls With Barbell",
  "license": "CC-BY-SA 4.0",
  "author": "Everkinetic",
  "source": "https://wger.de/de/exercise/91",
  "file": "assets/img/ex/bi-1.jpg"
 },
 "bi-2": {
  "exercise": "Biceps Curls With Dumbbell",
  "license": "CC-BY-SA 4.0",
  "author": "Everkinetic",
  "source": "https://wger.de/de/exercise/92",
  "file": "assets/img/ex/bi-2.jpg"
 },
 "bi-3": {
  "exercise": "Hammer Curls",
  "license": "CC-BY-SA 4.0",
  "author": "Everkinetic",
  "source": "https://wger.de/de/exercise/272",
  "file": "assets/img/ex/bi-3.jpg"
 },
 "bi-4": {
  "exercise": "Preacher Curls",
  "license": "CC-BY-SA 4.0",
  "author": "Everkinetic",
  "source": "https://wger.de/de/exercise/465",
  "file": "assets/img/ex/bi-4.jpg"
 },
 "bi-5": {
  "exercise": "Straight Bar Cable Curls",
  "license": "CC-BY-SA 3.0",
  "author": "",
  "source": "https://wger.de/de/exercise/912",
  "file": "assets/img/ex/bi-5.jpg"
 },
 "tri-1": {
  "exercise": "Tricep Pushdown on Cable",
  "license": "CC-BY-SA 3.0",
  "author": "",
  "source": "https://wger.de/de/exercise/805",
  "file": "assets/img/ex/tri-1.jpg"
 },
 "tri-2": {
  "exercise": "Skullcrusher SZ-bar",
  "license": "CC-BY-SA 4.0",
  "author": "Everkinetic",
  "source": "https://wger.de/de/exercise/246",
  "file": "assets/img/ex/tri-2.jpg"
 },
 "tri-3": {
  "exercise": "Dips",
  "license": "CC-BY-SA 3.0",
  "author": "cshep442",
  "source": "https://wger.de/de/exercise/194",
  "file": "assets/img/ex/tri-3.jpg"
 },
 "tri-4": {
  "exercise": "Triceps Kickback",
  "license": "CC BY-SA 3.0",
  "author": "Everkinetic",
  "source": "https://commons.wikimedia.org/wiki/File:Triceps-kickback-1.gif",
  "file": "assets/img/ex/tri-4.jpg"
 },
 "leg-1": {
  "exercise": "Barbell Back Squat",
  "license": "CC BY 2.0",
  "author": "Wikimedia Commons contributor",
  "source": "https://commons.wikimedia.org/wiki/File:Woman_doing_squat_workout_in_gym_with_barbell,_back_view.jpg",
  "file": "assets/img/ex/leg-1.jpg"
 },
 "leg-2": {
  "exercise": "Leg Presses (narrow)",
  "license": "CC-BY-SA 3.0",
  "author": "",
  "source": "https://wger.de/de/exercise/373",
  "file": "assets/img/ex/leg-2.jpg"
 },
 "leg-3": {
  "exercise": "Leg Extension",
  "license": "CC-BY-SA 3.0",
  "author": "gustavo5",
  "source": "https://wger.de/de/exercise/369",
  "file": "assets/img/ex/leg-3.jpg"
 },
 "leg-4": {
  "exercise": "Leg Curls (laying)",
  "license": "CC-BY-SA 3.0",
  "author": "gustavo5",
  "source": "https://wger.de/de/exercise/365",
  "file": "assets/img/ex/leg-4.jpg"
 },
 "leg-5": {
  "exercise": "Lunges",
  "license": "CC-BY-SA 3.0",
  "author": "Franpol",
  "source": "https://wger.de/de/exercise/984",
  "file": "assets/img/ex/leg-5.jpg"
 },
 "gl-1": {
  "exercise": "Hip Thrust",
  "license": "CC-BY-SA 3.0",
  "author": "gustavo5",
  "source": "https://wger.de/de/exercise/294",
  "file": "assets/img/ex/gl-1.jpg"
 },
 "gl-2": {
  "exercise": "Bulgarian split squats left",
  "license": "CC-BY-SA 3.0",
  "author": "Franpol",
  "source": "https://wger.de/de/exercise/988",
  "file": "assets/img/ex/gl-2.jpg"
 },
 "gl-3": {
  "exercise": "rubber band glute kickback",
  "license": "CC-BY-SA 3.0",
  "author": "",
  "source": "https://wger.de/de/exercise/1613",
  "file": "assets/img/ex/gl-3.jpg"
 },
 "gl-4": {
  "exercise": "Machine Hip Abduction",
  "license": "CC-BY-SA 3.0",
  "author": "",
  "source": "https://wger.de/de/exercise/1748",
  "file": "assets/img/ex/gl-4.jpg"
 },
 "ab-1": {
  "exercise": "Crunches",
  "license": "CC-BY-SA 4.0",
  "author": "",
  "source": "https://wger.de/de/exercise/167",
  "file": "assets/img/ex/ab-1.jpg"
 },
 "ab-2": {
  "exercise": "Leg Raises, Lying",
  "license": "CC-BY-SA 4.0",
  "author": "Everkinetic",
  "source": "https://wger.de/de/exercise/377",
  "file": "assets/img/ex/ab-2.jpg"
 },
 "ab-3": {
  "exercise": "Plank",
  "license": "CC-BY-SA 3.0",
  "author": "utkb",
  "source": "https://wger.de/de/exercise/458",
  "file": "assets/img/ex/ab-3.jpg"
 },
 "ab-4": {
  "exercise": "Russian Twist",
  "license": "CC-BY-SA 3.0",
  "author": "lion",
  "source": "https://wger.de/de/exercise/1193",
  "file": "assets/img/ex/ab-4.jpg"
 },
 "ca-1": {
  "exercise": "Treadmill Cardio",
  "license": "CC-BY-SA 3.0",
  "author": "",
  "source": "https://wger.de/de/exercise/1615",
  "file": "assets/img/ex/ca-1.jpg"
 },
 "ca-2": {
  "exercise": "Stationary bike cardio",
  "license": "CC-BY-SA 3.0",
  "author": "",
  "source": "https://wger.de/de/exercise/1618",
  "file": "assets/img/ex/ca-2.jpg"
 },
 "ca-4": {
  "exercise": "Jumping Jacks",
  "license": "CC-BY-SA 3.0",
  "author": "",
  "source": "https://wger.de/de/exercise/320",
  "file": "assets/img/ex/ca-4.jpg"
 }
};
