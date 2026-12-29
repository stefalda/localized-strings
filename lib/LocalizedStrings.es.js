// src/utils.ts
function e() {
	let e = "en-US";
	if (typeof navigator > "u") return e;
	let t = navigator;
	if (t) {
		if (t.language) return t.language;
		if (t.languages && t.languages[0]) return t.languages[0];
		if ("userLanguage" in t) return t.userLanguage;
		if ("browserLanguage" in t) return t.browserLanguage;
	}
	return e;
}
function t(e, t) {
	let n = Object.keys(t), r = [], i = e.split("-"), a = i.findIndex((e, t) => t > 0 && e.length === 1);
	for (; i.length;) {
		let e = i.join("-"), o = Object.prototype.hasOwnProperty.call(t, e) ? e : n.find((t) => t.toLowerCase() === e.toLowerCase());
		o !== void 0 && r.push(o), a > 0 && i.length > a ? i.length = a : i.pop();
	}
	return r;
}
function n(e) {
	let t = [
		"_interfaceLanguage",
		"_language",
		"_defaultLanguage",
		"_defaultLanguageFirstLevelKeys",
		"_translations",
		"_opts",
		"_availableLanguages",
		"__proto__",
		"_props"
	];
	e.forEach((e) => {
		if (t.indexOf(e) !== -1) throw Error(`${e} cannot be used as a key. It is a reserved word.`);
	});
}
function r(e) {
	let t = "";
	for (let n = 0; n < e; n += 1) t += "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789".charAt(Math.floor(Math.random() * 62));
	return t;
}
// src/LocalizedStrings.ts
var i = /(\{[\d|\w]+\})/, a = /(\$ref\{[\w|.]+\})/;
function o(e) {
	return typeof e == "object" && !!e && !Array.isArray(e);
}
var s = class {
	_opts;
	_interfaceLanguage;
	_language;
	_defaultLanguage;
	_translations = {};
	_props;
	_availableLanguages;
	constructor(t, n) {
		typeof n == "function" && (n = { customLanguageInterface: n }), this._opts = {
			customLanguageInterface: e,
			pseudo: !1,
			pseudoMultipleLanguages: !1,
			logsEnabled: !0,
			...n
		}, this._interfaceLanguage = this._opts.customLanguageInterface(), this._language = this._interfaceLanguage, this.setContent(t);
	}
	setContent(e) {
		for (let t of Object.values(e)) n(Object.keys(t));
		this._availableLanguages = Object.keys(e), this._defaultLanguage = this._availableLanguages[0], this._props = e, this._opts.pseudo && this._pseudoAllValues(this._props), this.setLanguage(this._interfaceLanguage);
	}
	_pseudoAllValues(e) {
		Object.keys(e).forEach((t) => {
			if (typeof e[t] == "object") this._pseudoAllValues(e[t]);
			else if (typeof e[t] == "string") {
				if (e[t].indexOf("[") === 0 && e[t].lastIndexOf("]") === e[t].length - 1) return;
				let n = e[t].split(" ");
				for (let e = 0; e < n.length; e += 1) {
					if (n[e].match(i) || n[e].match(a)) continue;
					let t = n[e].length;
					this._opts.pseudoMultipleLanguages && (t = Math.floor(t * 1.4)), n[e] = r(t);
				}
				e[t] = `[${n.join(" ")}]`;
			}
		});
	}
	setLanguage(e) {
		let n = t(e, this._props);
		this._language = n[0] ?? this._defaultLanguage;
		for (let e of Object.keys(this._translations)) delete this[e];
		this._translations = {};
		for (let e of n) this._fallbackValues(this._props[e], this._translations);
		n.includes(this._defaultLanguage) || (!n.length && this._opts.logsEnabled && console.log(`No localization found for language '${e}', using '${this._defaultLanguage}'`), this._fallbackValues(this._props[this._defaultLanguage], this._translations, n.length > 0)), Object.assign(this, this._translations);
	}
	_fallbackValues(e, t, n = !1) {
		for (let [r, i] of Object.entries(e)) i !== void 0 && (Object.prototype.hasOwnProperty.call(t, r) || (Object.defineProperty(t, r, {
			value: o(i) ? {} : i,
			enumerable: !0,
			writable: !0,
			configurable: !0
		}), n && this._opts.logsEnabled && !o(i) && console.log(`🚧 👷 key '${r}' not found in localizedStrings for language ${this._language} 🚧`)), o(i) && o(t[r]) && this._fallbackValues(i, t[r], n));
	}
	getLanguage() {
		return this._language;
	}
	getInterfaceLanguage() {
		return this._interfaceLanguage;
	}
	getAvailableLanguages() {
		return this._availableLanguages;
	}
	formatString(e, ...t) {
		let n = e || "";
		return typeof n == "string" && (n = this.getString(e, null, !0) ?? n), n.split(a).filter(Boolean).map((t) => {
			if (t.match(a)) {
				let n = t.slice(5, -1), r = this.getString(n);
				return r === null ? (this._opts.logsEnabled && console.log(`No Localization ref found for '${t}' in string '${e}'`), `$ref(id:${n})`) : r;
			}
			return t;
		}).join("").split(i).filter(Boolean).map((e) => {
			if (e.match(i)) {
				let n = e.slice(1, -1), r = t[n];
				return r === void 0 && t[0] && (r = t[0][n]), r;
			}
			return e;
		}).join("");
	}
	getString(e, n, r = !1) {
		if (typeof e != "string") return null;
		let i = e.split("."), a = (e) => {
			let t = e;
			for (let e of i) {
				if (t == null || !Object.prototype.hasOwnProperty.call(t, e)) return;
				t = t[e];
			}
			return t;
		}, o = !r && this._opts.logsEnabled;
		if (n) {
			for (let e of t(n, this._props)) {
				let t = a(this._props[e]);
				if (t !== void 0) return t;
			}
			let r = a(this._props[this._defaultLanguage]);
			if (r !== void 0) return o && console.log(`Key '${e}' not found for '${n}', using '${this._defaultLanguage}'`), r;
		} else {
			let e = a(this._translations);
			if (e !== void 0) return e;
		}
		return o && console.log(`No localization found for key '${e}' and language '${n || this._language}'`), null;
	}
	getContent() {
		return this._props;
	}
};
export { s as default };
