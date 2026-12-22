# formsey

All native fields of [Formsey](https://github.com/floreysoft/formsey), responsive forms from JSON definitions,
in one package: `@formsey/fields-native`, `@formsey/fields-native-extended`
and `@formsey/fields-compound`.

```
npm install formsey
```

It also contains a bundle for pages without a build step:

```html
<!doctype html>
<meta charset="utf-8">
<script type="module" src="https://unpkg.com/formsey"></script>
<formsey-form></formsey-form>
<script type="module">
  document.querySelector('formsey-form').definition = {
    type: "form",
    fields: [{ type: "string", name: "name", label: "Name" }]
  }
</script>
```

The bundle contains Lit. Do not combine it with the packages on one page.

## More

Definitions, layouts, events and validation are described in the
[documentation of Formsey](https://github.com/floreysoft/formsey#readme).

## License

MIT
