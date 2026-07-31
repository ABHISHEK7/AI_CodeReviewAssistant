import CodeMirror from '@uiw/react-codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { php } from '@codemirror/lang-php';

const extensionsByLanguage = {
  javascript: [javascript({ jsx: true })],
  php: [php()],
};

export default function CodeEditor({ language, value, onChange, disabled }) {
  const extensions = extensionsByLanguage[language] || extensionsByLanguage.javascript;

  return (
    <div className="code-editor-wrapper">
      <CodeMirror
        value={value}
        height="420px"
        theme="dark"
        extensions={extensions}
        onChange={onChange}
        editable={!disabled}
        basicSetup={{
          lineNumbers: true,
          foldGutter: true,
          highlightActiveLine: true,
          autocompletion: true,
        }}
      />
    </div>
  );
}
