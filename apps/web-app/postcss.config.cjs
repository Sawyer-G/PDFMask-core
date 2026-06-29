module.exports = {
  plugins: {
    "@tailwindcss/postcss": {},
    // Keep Mantine support for existing components
    "postcss-preset-mantine": {},
    "postcss-simple-vars": {
      variables: {
        "mantine-breakpoint-xs": "36em",
        "mantine-breakpoint-sm": "48em",
        "mantine-breakpoint-md": "62em",
        "mantine-breakpoint-lg": "75em",
        "mantine-breakpoint-xl": "88em",
        // 添加Swagger UI需要的变量
        "$vocabulary": "20px",
        "$vocabulary-uri": "20px",
      },
    },
  },
};
