# Morph — Morpheme Practice

A small, static morpheme quiz website. It works with GitHub Pages and does not need a backend, accounts, or a database.

## Add or edit questions

Open **`questions.json`** in the repository and add a new object inside the `questions` array:

```json
{
  "id": "q026",
  "category": "PREFIX",
  "prompt": "What does the prefix “anti-” mean?",
  "answer": "against",
  "explanation": "Anti- means against or opposed to."
}
```

Give each question a unique `id`. Keep the JSON commas and quotation marks valid. The `answer` field is the correct answer.

### Where do the wrong choices come from?

You do **not** need to type wrong choices. The quiz automatically picks up to three different answers from the `answer` fields of other questions in `questions.json`, then mixes them with the current question's correct answer. So, when you add more questions, they also become possible wrong choices for other questions.

Try to keep answers short and distinct (for example, “before”, “after”, “life”, “write”). If the deck has fewer than four distinct answers, a question will have fewer than four choices.

## Run it

Because the app loads a JSON file, use a local web server rather than opening `index.html` directly. For example, with Python:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Publish with GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select **main** and **/(root)**, then save.
4. Wait for GitHub Pages to publish the site.

Points and streak are saved in that browser using local storage. They are not shared between devices.