// Renderiza o <template id="tpl"> com os valores de renderVals() e atualiza só o que mudou.
class DCLogic {
  constructor(props) { this.props = props || {}; this.state = {}; }
  setState(s) { Object.assign(this.state, typeof s === 'function' ? s(this.state) : s); this._render(); }
}
function iniciar(Component) {
  const app = document.getElementById('app');
  const tpl = document.getElementById('tpl').content;
  const only = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  const get = (path, v) => path === 'true' ? true : path === 'false' ? false
    : path.split('.').reduce((o, k) => (o == null ? o : o[k]), v);
  const fill = (s, v) => s.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, p) => { const x = get(p, v); return x == null ? '' : String(x); });

  function build(node, v, out) {
    if (node.nodeType === 3) { out.appendChild(document.createTextNode(fill(node.data, v))); return; }
    if (node.nodeType !== 1) return;
    const tag = node.localName;
    if (tag === 'sc-if') {
      if (get(only.exec(node.getAttribute('value'))[1], v)) node.childNodes.forEach((c) => build(c, v, out));
      else node.childNodes.forEach(() => out.appendChild(document.createComment('')));
      return;
    }
    if (tag === 'sc-for') {
      const as = node.getAttribute('as');
      (get(only.exec(node.getAttribute('list'))[1], v) || []).forEach((item, i) => {
        const scope = Object.assign({}, v, { [as]: item, $index: i });
        node.childNodes.forEach((c) => build(c, scope, out));
      });
      return;
    }
    const el = document.importNode(node, false);
    for (const a of Array.from(node.attributes)) {
      if (a.name.startsWith('on')) { el.removeAttribute(a.name); el['_' + a.name] = get(only.exec(a.value)[1], v); }
      else if (a.value.includes('{{')) el.setAttribute(a.name, fill(a.value, v));
    }
    node.childNodes.forEach((c) => build(c, v, el));
    out.appendChild(el);
  }
  function patch(old, neu) {
    const a = Array.from(old.childNodes), b = Array.from(neu.childNodes);
    b.forEach((n, i) => {
      const o = a[i];
      if (!o) { old.appendChild(n); wire(n); return; }
      if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) { old.replaceChild(n, o); wire(n); return; }
      if (n.nodeType !== 1) { if (o.data !== n.data) o.data = n.data; return; }
      for (const x of Array.from(n.attributes)) if (o.getAttribute(x.name) !== x.value) o.setAttribute(x.name, x.value);
      for (const x of Array.from(o.attributes)) if (!n.hasAttribute(x.name)) o.removeAttribute(x.name);
      o.onclick = n._onclick || null;
      patch(o, n);
    });
    a.slice(b.length).forEach((o) => o.remove());
  }
  function wire(n) { if (n.nodeType !== 1) return; if (n._onclick) n.onclick = n._onclick; n.childNodes.forEach(wire); }

  const c = new Component({});
  c._render = () => {
    const frag = document.createDocumentFragment(), v = c.renderVals();
    tpl.childNodes.forEach((n) => build(n, v, frag));
    patch(app, frag);
  };
  c._render();
}
