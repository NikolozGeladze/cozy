const createTranslatedNameSchema = (
  mongoose,
  fieldLabel = "name",
  maxLength = 200
) => {
  const createLanguageField = (language) => ({
    type: String,
    required: [
      true,
      `${language} ${fieldLabel} is required`,
    ],
    trim: true,
    minlength: [
      1,
      `${language} ${fieldLabel} cannot be empty`,
    ],
    maxlength: [
      maxLength,
      `${language} ${fieldLabel} cannot exceed ${maxLength} characters`,
    ],
  });

  return new mongoose.Schema(
    {
      en: createLanguageField("English"),
      ge: createLanguageField("Georgian"),
      ru: createLanguageField("Russian"),
    },
    {
      _id: false,
    }
  );
};

module.exports = createTranslatedNameSchema;