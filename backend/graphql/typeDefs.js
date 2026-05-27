const typeDefs = `#graphql

  """Категория курсов (одна категория → много курсов)"""
  type Category {
    id: ID!
    name: String!
    description: String
    """Все курсы данной категории (вложенный резолвер)"""
    products: [Product!]!
  }

  """Курс в каталоге"""
  type Product {
    id: ID!
    title: String!
    price: Float!
    description: String
    inStock: Boolean!
    """Категория курса (вложенный резолвер)"""
    category: Category!
  }

  # ── Запросы (чтение) ──────────────────────────────────
  type Query {
    """Получить все курсы"""
    products: [Product!]!

    """Получить курс по id"""
    product(id: ID!): Product

    """Получить все категории"""
    categories: [Category!]!

    """Получить категорию по id"""
    category(id: ID!): Category
  }

  # ── Мутации (изменение данных) ────────────────────────
  type Mutation {
    """Создать новую категорию"""
    createCategory(name: String!, description: String): Category!

    """Создать новый курс"""
    createProduct(
      title: String!
      price: Float!
      description: String
      inStock: Boolean
      categoryId: ID!
    ): Product!
  }
`;

module.exports = { typeDefs };
