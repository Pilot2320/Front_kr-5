const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  _id: String,
  title: { type: String, required: true },
  category: { type: String, required: true },
  description: { type: String, default: "" },
  price: { type: Number, required: true },
  stock: { type: Number, required: true, default: 0 },
});

const Product = mongoose.model("Product", productSchema);

async function connectMongo() {
  await mongoose.connect(process.env.MONGO_URL || "mongodb://mongo:27017/mindbloom");
  console.log("MongoDB: подключена");
}

async function initMongo() {
  const count = await Product.countDocuments();
  if (count === 0) {
    try {
      await Product.insertMany([
        { _id: "crs001", title: "Осознанность и Медитация", category: "Mindfulness", description: "Практический курс медитации, снижения стресса и глубокой осознанности.", price: 1990, stock: 50 },
        { _id: "crs002", title: "Эмоциональный Интеллект", category: "Mindfulness", description: "Развитие EQ, навыков саморегуляции, эмпатии и экологичного общения.", price: 3490, stock: 35 },
        { _id: "crs003", title: "Тайм-Менеджмент и Личная Эффективность", category: "Productivity", description: "Система управления временем, борьбы с прокрастинацией и достижения целей.", price: 2490, stock: 40 },
        { _id: "crs004", title: "Ораторское Мастерство и Уверенность", category: "Communication", description: "Преодоление страха сцены, постановка голоса и основы риторики.", price: 2990, stock: 25 },
        { _id: "crs005", title: "Финансовая Грамотность и Инвестиции", category: "Finance", description: "Управление личным бюджетом, финансовое планирование и портфельные инвестиции.", price: 4990, stock: 20 },
        { _id: "crs006", title: "Нейропластичность: Как Разогнать Мозг", category: "Productivity", description: "Научные методики тренировки памяти, внимания и повышения обучаемости.", price: 3990, stock: 15 },
      ], { ordered: false });
      console.log("MongoDB: обучающие курсы созданы");
    } catch (err) {
      if (err.code !== 11000) throw err;
      console.log("MongoDB: обучающие курсы уже существуют");
    }
  }
}

module.exports = { Product, connectMongo, initMongo };

