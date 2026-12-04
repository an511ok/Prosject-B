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
  { id: "fern", name: "腎蕨", category: "plant", clue: "留意潮濕陰涼處，看看是否有一叢叢向外舒展的羽狀葉片。成熟葉背面可能看見排列整齊的褐色小點。", difficultyRank: 1, sequenceOrder: 1, score: 10, seriesId: "green-corners", difficulty: "簡單" },
  { id: "oxalis", name: "紫花酢漿草", category: "plant", clue: "找找陽光照得到的草地邊緣。三片心形小葉會隨光線開合，白天也可能看見淡紫色的小花。", difficultyRank: 1, sequenceOrder: 2, score: 10, seriesId: "green-corners", difficulty: "簡單" },
  { id: "bougainvillea", name: "九重葛", category: "plant", clue: "觀察牆邊或圍籬旁的攀爬枝條，鮮豔的紙質薄片包圍著中央細小的花。", difficultyRank: 2, sequenceOrder: 3, score: 20, seriesId: "garden-colors", difficulty: "中等" },
  { id: "sparrow", name: "麻雀", category: "bird", clue: "在樹叢、屋簷或草地附近聽聽細碎的啁啾聲，留意一群小型、棕灰色的鳥在地面跳動。", difficultyRank: 1, sequenceOrder: 1, score: 10, seriesId: "city-birds", difficulty: "簡單" },
  { id: "pigeon", name: "斑頸鳩", category: "bird", clue: "公園樹枝或電線上常有安靜停棲的中型鳥。看看牠頸側是否有黑白相間的細點斑紋。", difficultyRank: 1, sequenceOrder: 2, score: 10, seriesId: "city-birds", difficulty: "簡單" },
  { id: "egret", name: "小白鷺", category: "bird", clue: "在池塘、溪邊或濕地留意全身白色、腳趾鮮黃的涉禽，觀察牠慢步尋找食物的樣子。", difficultyRank: 2, sequenceOrder: 3, score: 20, seriesId: "wetland-wings", difficulty: "中等" },
];

export const series = [
  { id: "green-corners", name: "街角綠意", category: "plant", speciesIds: ["fern", "oxalis"], badge: "綠意漫步者", description: "發現藏在日常角落裡的生命力。" },
  { id: "garden-colors", name: "花園色彩", category: "plant", speciesIds: ["bougainvillea"], badge: "花影收藏家", description: "記錄城市裡的繽紛花影。" },
  { id: "city-birds", name: "城市飛羽", category: "bird", speciesIds: ["sparrow", "pigeon"], badge: "城市觀鳥新手", description: "認識與我們共享城市的鄰居。" },
  { id: "wetland-wings", name: "水岸來客", category: "bird", speciesIds: ["egret"], badge: "水岸守望者", description: "在水邊安靜觀察來訪的鳥兒。" },
];

export const orderedSpecies = (category) => species
  .filter((item) => item.category === category && item.active !== false)
  .sort((a, b) => a.difficultyRank - b.difficultyRank || a.sequenceOrder - b.sequenceOrder);
