const axios = require("axios");
const { generateText } = require("../helpers/gemini");

jest.mock("axios");

const answer = (text) => ({ data: { candidates: [{ content: { parts: [{ text }] } }] } });
const url = (model) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

beforeAll(() => {
  process.env.GEMINI_API_KEY = "test-key";
});

beforeEach(() => {
  axios.post.mockReset();
});

describe("gemini helper", () => {
  test("sends the prompt to the main model with the key header, minimal thinking, and a 10 s timeout", async () => {
    axios.post.mockResolvedValue(answer("Ringkasan singkat."));

    const text = await generateText("Tulis ringkasan");

    expect(text).toBe("Ringkasan singkat.");
    expect(axios.post).toHaveBeenCalledTimes(1);
    expect(axios.post).toHaveBeenCalledWith(
      url("gemini-3.5-flash-lite"),
      {
        contents: [{ parts: [{ text: "Tulis ringkasan" }] }],
        generationConfig: { thinkingConfig: { thinkingLevel: "MINIMAL" } },
      },
      { headers: { "x-goog-api-key": "test-key" }, timeout: 10000 }
    );
  });

  test("joins the text parts and skips thought parts", async () => {
    axios.post.mockResolvedValue({
      data: { candidates: [{ content: { parts: [{ text: "pikiran", thought: true }, { text: "Kalimat satu. " }, { text: "Kalimat dua." }] } }] },
    });

    expect(await generateText("x")).toBe("Kalimat satu. Kalimat dua.");
  });

  test("the fallback model is tried once when the main model fails", async () => {
    axios.post.mockRejectedValueOnce(new Error("Request failed with status code 503")).mockResolvedValueOnce(answer("Dari cadangan."));

    expect(await generateText("x")).toBe("Dari cadangan.");
    expect(axios.post).toHaveBeenCalledTimes(2);
    expect(axios.post.mock.calls[1][0]).toBe(url("gemini-3.1-flash-lite"));
  });

  test("an empty answer counts as a failure", async () => {
    axios.post.mockResolvedValueOnce({ data: { candidates: [] } }).mockResolvedValueOnce(answer("Dari cadangan."));

    expect(await generateText("x")).toBe("Dari cadangan.");
  });

  test("both models fail: the error is thrown to the caller", async () => {
    axios.post.mockRejectedValue(new Error("timeout of 10000ms exceeded"));

    await expect(generateText("x")).rejects.toThrow("timeout of 10000ms exceeded");
    expect(axios.post).toHaveBeenCalledTimes(2);
  });
});
