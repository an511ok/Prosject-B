export const categories = {
  plant: { label: "植物", icon: "✿", plural: "植物觀察", color: "leaf" },
  bird: { label: "鳥類", icon: "⌁", plural: "鳥類觀察", color: "sky" },
};

export const tags = {
  plant: ["萌芽", "展葉", "開花", "結果", "落葉"],
  bird: ["取食", "飛行", "停棲", "鳴叫", "理羽"],
};

// 示範內容供操作流程驗收；正式試用前需替換為需求方核定的物種資料。
export const species = [
  { id: "beggarticks", name: "大花咸豐草", category: "plant", clue: "路邊常見的白色小花有白色花瓣和黃色花心。成熟果實是黑色細長針狀，俗稱鬼針草，很容易黏在褲管上。", sequenceOrder: 1, score: 10, seriesId: "roadside-plants" },
  { id: "oxalis", name: "酢漿草", category: "plant", clue: "看看葉片是不是由三片心形小葉組成，像幸運草的親戚；花朵可能是粉紫色，也可能是黃色。", sequenceOrder: 2, score: 10, seriesId: "roadside-plants" },
  { id: "sensitive-plant", name: "含羞草", category: "plant", clue: "羽狀複葉受到輕觸會閉合下垂；開花時能看見粉紅色、毛茸茸的圓球狀花。", sequenceOrder: 3, score: 10, seriesId: "roadside-plants" },
  { id: "plantain", name: "車前草", category: "plant", clue: "葉片從地面呈蓮座狀貼地生長，葉脈有明顯的弧形平行紋，中間抽出細長花穗；葉柄受損時可能牽出維管束絲。", sequenceOrder: 4, score: 10, seriesId: "roadside-plants" },
  { id: "dandelion", name: "蒲公英（台灣蒲公英／兔兒菜）", category: "plant", clue: "葉緣有像獅子牙齒般的深鋸齒，開鮮黃色舌狀花；果實成熟後形成白色絨毛球，風吹就會散開。", sequenceOrder: 5, score: 10, seriesId: "roadside-plants" },
  { id: "carpet-grass", name: "地毯草（或台北草）", category: "plant", clue: "公園草皮常見的主力，匍匐貼地生長、耐踩踏。地毯草葉片較寬扁，台北草葉片則細尖如針。", sequenceOrder: 6, score: 10, seriesId: "roadside-plants" },
  { id: "hibiscus", name: "朱槿（扶桑花）", category: "plant", clue: "公園圍籬常見的大花有紅、粉、黃等鮮豔顏色；花心伸出一根長長的雄蕊柱，像吐著舌頭。", sequenceOrder: 7, score: 10, seriesId: "garden-flowers" },
  { id: "ixora", name: "仙丹花", category: "plant", clue: "葉片十字對生，許多小花聚成圓球狀花團，常見橘紅色；細長花管裡藏著微甜花蜜。", sequenceOrder: 8, score: 10, seriesId: "garden-flowers" },
  { id: "azalea", name: "杜鵑花", category: "plant", clue: "春季盛開，枝葉摸起來有細毛，花朵呈漏斗狀，花瓣內側常有深色斑點；花謝後會留下蒴果。", sequenceOrder: 9, score: 10, seriesId: "garden-flowers" },
  { id: "small-leaf-terminalia", name: "小葉欖仁", category: "plant", clue: "樹冠像一層層撐開的綠雨傘，層次分明；小而密的葉片集中在枝條末端，秋冬會落葉。", sequenceOrder: 10, score: 10, seriesId: "campus-trees" },
  { id: "large-leaf-terminalia", name: "大葉欖仁", category: "plant", clue: "倒卵形葉片大如手掌，秋冬先轉成鮮紅色再落葉；果實扁平，像小橄欖。", sequenceOrder: 11, score: 10, seriesId: "campus-trees" },
  { id: "flamegold", name: "台灣欒樹", category: "plant", clue: "樹皮有雲片狀剝落；秋天先開金黃色小花，接著結出最顯眼的粉紅色燈籠狀蒴果。", sequenceOrder: 12, score: 10, seriesId: "campus-trees" },
  { id: "camphor-tree", name: "樟樹", category: "plant", clue: "揉碎葉片會聞到濃郁樟腦香氣，樹皮有深縱裂紋；老葉掉落前會轉成橘紅色。", sequenceOrder: 13, score: 10, seriesId: "campus-trees" },
  { id: "banyan", name: "榕樹", category: "plant", clue: "枝幹垂掛許多像鬍鬚的氣生根；葉柄或枝條折斷時會流出白色乳汁。", sequenceOrder: 14, score: 10, seriesId: "campus-trees" },
  { id: "blackboard-tree", name: "黑板樹", category: "plant", clue: "樹幹筆直高大，葉片輪生排列，像小電風扇葉片繞成一圈；秋冬開花時會散發強烈的特殊氣味。", sequenceOrder: 15, score: 10, seriesId: "campus-trees" },
  { id: "golden-shower-tree", name: "阿勃勒", category: "plant", clue: "初夏滿樹垂掛一串串金黃色花朵，像下起黃金雨；之後結出長條圓柱形、黑褐色的堅硬豆莢。", sequenceOrder: 16, score: 10, seriesId: "campus-trees" },
  { id: "flame-tree", name: "鳳凰木", category: "plant", clue: "葉片是細緻的二回羽狀複葉，像羽毛；初夏開滿火紅色花朵，之後結出大型扁平木質豆莢。", sequenceOrder: 17, score: 10, seriesId: "campus-trees" },
  { id: "bishopwood", name: "茄冬", category: "plant", clue: "樹幹粗壯深褐色；一支葉柄上固定長出三片小葉，是醒目的三出複葉，果實成串像迷你小龍眼。", sequenceOrder: 18, score: 10, seriesId: "campus-trees" },
  { id: "bodhi-tree", name: "菩提樹", category: "plant", clue: "葉片呈心形，葉尖拖著細長的滴水葉尖，葉脈呈網狀；秋冬常大量落葉。", sequenceOrder: 19, score: 10, seriesId: "campus-trees" },
  { id: "golden-dewdrop", name: "金露花", category: "plant", clue: "常被修剪成整齊綠籬，葉色偏黃綠，開淡紫色小花並結成串串金黃色圓果；果實有毒，不可食用。", sequenceOrder: 20, score: 10, seriesId: "garden-flowers" },
  { id: "malayan-night-heron", name: "黑冠麻鷺", category: "bird", clue: "校園草地常客，俗稱「大笨鳥」。全身紅褐色帶黑色細紋，頭頂有黑色長冠羽；受驚時常定格不動。", sequenceOrder: 1, score: 10, seriesId: "wetland-wings" },
  { id: "night-heron", name: "夜鷺", category: "bird", clue: "到水邊找找看。成鳥頭頂與背部深藍黑色、腹部灰白，眼睛紅色；亞成鳥全身褐色，布滿白色水滴狀斑點。", sequenceOrder: 2, score: 10, seriesId: "wetland-wings" },
  { id: "little-egret", name: "小白鷺", category: "bird", clue: "水邊常見的純白鷺科鳥類，脖子長、嘴尖而黑，腳也是黑色，但腳趾是黃色的，像穿著黑襪黃鞋；繁殖期後腦會長出兩根長飾羽。", sequenceOrder: 3, score: 10, seriesId: "wetland-wings" },
  { id: "great-egret", name: "大白鷺", category: "bird", clue: "冬季到水邊觀察。牠比小白鷺大一號，脖子極長並呈 S 型；黑腳、黑色腳趾，非繁殖期嘴呈黃色。", sequenceOrder: 4, score: 10, seriesId: "wetland-wings" },
  { id: "cattle-egret", name: "黃頭鷺（牛背鷺）", category: "bird", clue: "春夏到都市綠地或農田找找看，牠常跟著割草機或牛隻在草地覓食。牠有鷺科鳥類長脖子、尖嘴的特徵；嘴黃、腳黑，繁殖期頭、頸和背部會變成橘黃色。", sequenceOrder: 5, score: 10, seriesId: "wetland-wings" },
  { id: "sparrow", name: "麻雀", category: "bird", clue: "留意牠臉頰上的黑色圓斑、栗褐色頭頂和帶黑褐縱紋的背部。麻雀常成群在地面跳躍。", sequenceOrder: 6, score: 10, seriesId: "city-birds" },
  { id: "light-vented-bulbul", name: "白頭翁", category: "bird", clue: "聽聽清脆多變的叫聲，再找找後腦勺那一大塊純白色羽斑、黑色臉頰和橄欖綠背部。", sequenceOrder: 7, score: 10, seriesId: "city-birds" },
  { id: "swinhoes-white-eye", name: "斯氏繡眼（綠繡眼）", category: "bird", clue: "體型迷你，全身黃綠色；看牠眼眶周圍一圈明顯的白色羽毛，像戴著白框眼鏡。", sequenceOrder: 8, score: 10, seriesId: "city-birds" },
  { id: "golden-backed-pigeon", name: "金背鳩", category: "bird", clue: "這種體型較大的鳩，背部有明顯紅褐色鱗片狀斑紋，頸側帶著黑白相間的條紋。", sequenceOrder: 9, score: 10, seriesId: "city-birds" },
  { id: "spotted-dove", name: "珠頸斑鳩", category: "bird", clue: "最常見的斑鳩之一。後頸有一大片黑底白點的斑紋，像珍珠項鍊或圍巾；背部灰褐色。", sequenceOrder: 10, score: 10, seriesId: "city-birds" },
  { id: "rock-pigeon", name: "野鴿", category: "bird", clue: "常在公園廣場出現，羽色多變，常見灰色身體與翅上兩道黑斑。注意牠嘴基的白色肉瘤和紅色腳趾。", sequenceOrder: 11, score: 10, seriesId: "city-birds" },
  { id: "eurasian-magpie", name: "喜鵲", category: "bird", clue: "黑白分明：肩部和腹部純白，其餘大多是黑色，陽光下帶藍綠色光澤，尾羽很長。", sequenceOrder: 12, score: 10, seriesId: "city-birds" },
  { id: "gray-treepie", name: "樹鵲", category: "bird", clue: "到綠地的樹梢找找看。牠頭臉黑色、背部紅褐色、腹部灰白，黑翅上有明顯小白斑；「嘎—嘎—」或像金屬摩擦的叫聲是重要線索。", sequenceOrder: 13, score: 10, seriesId: "city-birds" },
];

export const series = [
  { id: "roadside-plants", name: "路邊小草", category: "plant", speciesIds: ["beggarticks", "oxalis", "sensitive-plant", "plantain", "dandelion", "carpet-grass"], badge: "草地觀察家", description: "從路邊與草地發現不顯眼的小生命。" },
  { id: "garden-flowers", name: "庭園花影", category: "plant", speciesIds: ["hibiscus", "ixora", "azalea", "golden-dewdrop"], badge: "花影收藏家", description: "認識校園圍籬與庭園裡的花朵。" },
  { id: "campus-trees", name: "校園樹木", category: "plant", speciesIds: ["small-leaf-terminalia", "large-leaf-terminalia", "flamegold", "camphor-tree", "banyan", "blackboard-tree", "golden-shower-tree", "flame-tree", "bishopwood", "bodhi-tree"], badge: "樹木觀察員", description: "記住校園裡常見樹木的葉、花、果與季節。" },
  { id: "wetland-wings", name: "水岸來客", category: "bird", speciesIds: ["malayan-night-heron", "night-heron", "little-egret", "great-egret", "cattle-egret"], badge: "水岸守望者", description: "認識鷺科鳥類及牠們的水岸與草地環境。" },
  { id: "city-birds", name: "城市飛羽", category: "bird", speciesIds: ["sparrow", "light-vented-bulbul", "swinhoes-white-eye", "golden-backed-pigeon", "spotted-dove", "rock-pigeon", "eurasian-magpie", "gray-treepie"], badge: "城市觀鳥新手", description: "認識與我們共享綠地和城市的鳥鄰居。" },
];

export const orderedSpecies = (category) => species
  .filter((item) => item.category === category && item.active !== false)
  .sort((a, b) => a.sequenceOrder - b.sequenceOrder);


export const pointAchievements = [
  { id: "first-sprout", title: "萌芽觀察者", points: 10, icon: "🌱", description: "第一次完成自然觀察。" },
  { id: "green-trail", title: "綠徑漫遊者", points: 50, icon: "🍃", description: "沿著線索，認識更多身邊的生命。" },
  { id: "canopy-scout", title: "樹冠尋跡者", points: 100, icon: "🌳", description: "把目光帶到枝葉與季節的變化。" },
  { id: "wing-watcher", title: "飛羽記錄家", points: 180, icon: "🪶", description: "聽見城市裡的鳥鄰居。" },
  { id: "nature-collector", title: "自然圖鑑家", points: 260, icon: "🧭", description: "持續探索，讓自然收藏更加完整。" },
  { id: "field-naturalist", title: "生態守護者", points: 330, icon: "🏆", description: "完成所有探索目標，成為熟練的自然觀察家。" },
];
