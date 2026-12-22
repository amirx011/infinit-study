/* The study site runtime. Built into a single HTML file; no network access. */
(function () {
  'use strict';

  var React = window.React;
  var ReactDOM = window.ReactDOM;
  var html = window.htm.bind(React.createElement);
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;
  var useRef = React.useRef;

  var DATA = window.STUDY_DATA;
  var ARTICLES = DATA.articles;
  var SECTIONS = DATA.sections;
  var BY_ID = {};
  ARTICLES.forEach(function (article, index) {
    article.index = index;
    BY_ID[article.id] = article;
  });

  var SECTION_BY_ID = {};
  SECTIONS.forEach(function (section) {
    SECTION_BY_ID[section.id] = section;
    section.articles = ARTICLES.filter(function (article) {
      return article.section === section.id;
    });
  });

  var STUDY = window.__infinitStudy || null;

  function readVisitedArticles() {
    if (STUDY && STUDY.readArticles) return STUDY.readArticles();
    try {
      return new Set(JSON.parse(localStorage.getItem('infinit.study.read') || '[]'));
    } catch (error) {
      return new Set();
    }
  }

  function lastArticleHash() {
    if (STUDY && STUDY.lastArticle) return STUDY.lastArticle();
    try {
      return localStorage.getItem('infinit.study.lastArticle') || '';
    } catch (error) {
      return '';
    }
  }

  function parseRoute() {
    var query = new URLSearchParams(location.search);
    var hash = location.hash.replace(/^#\/?/, '');
    if (hash.indexOf('article/') === 0) {
      var id = decodeURIComponent(hash.slice(8));
      if (BY_ID[id]) return { kind: 'article', id: id };
    }
    if (hash.indexOf('section/') === 0) {
      var section = decodeURIComponent(hash.slice(8));
      if (SECTION_BY_ID[section]) return { kind: 'section', id: section };
    }
    if (hash && BY_ID[hash]) return { kind: 'article', id: hash };
    if (location.hash === '#/' || hash === '') {
      var fromQuery = query.get('article');
      if (fromQuery && BY_ID[fromQuery]) return { kind: 'article', id: fromQuery };
      var sectionQuery = query.get('section');
      if (sectionQuery && SECTION_BY_ID[sectionQuery]) {
        return { kind: 'section', id: sectionQuery };
      }
      return { kind: 'home' };
    }
    return { kind: 'home' };
  }

  function readTheme() {
    try {
      var stored = localStorage.getItem('infinit-study-theme');
      if (stored === 'light' || stored === 'dark') return stored;
    } catch (error) {
      /* file storage can be unavailable */
    }
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function writingTime(article) {
    var words = (article.title + ' ' + article.subtitle + ' ' + article.search).split(/\s+/).length;
    return Math.max(3, Math.round(words / 210));
  }

  function sectionOf(article) {
    return SECTION_BY_ID[article.section];
  }

  function groupTitle(article) {
    var section = sectionOf(article);
    if (!section) return '';
    for (var i = 0; i < section.groups.length; i += 1) {
      if (section.groups[i].id === article.group) return section.groups[i].title;
    }
    return '';
  }

  function IconMenu() {
    return html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>`;
  }
  function IconSearch() {
    return html`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>`;
  }
  function IconClose() {
    return html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>`;
  }
  function IconSun() {
    return html`<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4" /></svg>`;
  }
  function IconMoon() {
    return html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2Z" /></svg>`;
  }
  function IconArrowLeft() {
    return html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>`;
  }
  function IconArrowRight() {
    return html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>`;
  }
  function IconChevron() {
    return html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" /></svg>`;
  }
  function IconBook() {
    return html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21Z" /><path d="M4 5.5v15M8 7h8M8 11h8" /></svg>`;
  }

  function Rich(props) {
    return html`<${React.Fragment}>
      ${props.value.map(function (part, index) {
        if (part.type === 'math') {
          return html`<span
            key=${'m' + index}
            className="math-inline"
            dangerouslySetInnerHTML=${{ __html: part.html }}
          />`;
        }
        return part.text;
      })}
    <//>`;
  }

  function Formula(props) {
    var math = props.math;
    if (!math) return null;
    if (math.html) {
      return html`<div className=${'formula-math ' + (props.tone || '')}>
        <div dangerouslySetInnerHTML=${{ __html: math.html }} />
      </div>`;
    }
    return html`<div className=${'formula-math formula-plain ' + (props.tone || '')}>
      ${math.pretty || math.plain}
    </div>`;
  }

  function TryInInfinit(props) {
    if (!window.__infinitEmbedded || !props.expr) return null;
    return html`<a
      className="try-in-infinit"
      href=${'infinit://solve?expr=' + encodeURIComponent(props.expr)}
    >
      Try in Infinit <span aria-hidden="true">→</span>
    </a>`;
  }

  function ThemeButton(props) {
    var dark = props.theme === 'dark';
    return html`<button
      type="button"
      className="icon-button theme-toggle"
      onClick=${props.onToggle}
      aria-label=${dark ? 'Use the light theme' : 'Use the dark theme'}
      title=${dark ? 'Light theme' : 'Dark theme'}
    >
      ${dark ? html`<${IconSun} />` : html`<${IconMoon} />`}
    </button>`;
  }

  function Sidebar(props) {
    var query = props.query;
    var searching = query.trim().length > 0;
    var matches = props.matches;
    return html`<aside className="sidebar" aria-label="Study library navigation">
      <div className="sidebar-head">
        <a className="brand" href="#/" onClick=${props.onNavigate}>
          <span className="brand-mark" aria-hidden="true"></span>
          <span className="brand-text">
            <span className="brand-name">Infinit Lab</span>
            <span className="brand-sub">Study library</span>
          </span>
        </a>
        <button type="button" className="icon-button sidebar-close" onClick=${props.onClose} aria-label="Close navigation">
          <${IconClose} />
        </button>
      </div>

      <div className="search-wrap">
        <label className="sr-only" for="study-search">Search the articles</label>
        <span className="search-icon" aria-hidden="true"><${IconSearch} /></span>
        <input
          id="study-search"
          ref=${props.searchRef}
          type="search"
          value=${query}
          placeholder="Search articles"
          autoComplete="off"
          spellCheck="false"
          onInput=${function (event) { props.onQuery(event.target.value); }}
        />
        <kbd aria-hidden="true">/</kbd>
      </div>

      <nav className="side-nav" aria-label="Articles by section">
        ${SECTIONS.map(function (section) {
          var articles = section.articles.filter(function (article) {
            return matches(article);
          });
          if (searching && articles.length === 0) return null;
          var activeSection = props.route.kind === 'article'
            ? (BY_ID[props.route.id] && BY_ID[props.route.id].section)
            : (props.route.kind === 'section' ? props.route.id : null);
          var open = searching ? true : props.openSections.has(section.id);
          return html`<div className="side-section" data-tone=${toneOf(section)} key=${section.id}>
            <button
              type="button"
              className=${'side-section-toggle' + (activeSection === section.id ? ' active' : '')}
              aria-expanded=${open}
              aria-controls=${'side-list-' + section.id}
              onClick=${function () { props.onToggleSection(section.id); }}
            >
              <span className="side-chevron" aria-hidden="true"><${IconChevron} /></span>
              <span className="side-dot" aria-hidden="true"></span>
              <span className="side-title">${section.title}</span>
              <span className="side-count">${articles.length}</span>
            </button>
            ${open ? html`<ul id=${'side-list-' + section.id}>
              ${articles.map(function (article) {
                var active = props.route.kind === 'article' && props.route.id === article.id;
                var read = props.read && props.read.has('#/article/' + article.id);
                return html`<li key=${article.id}>
                  <a
                    className=${active ? 'active' : ''}
                    href=${'#/article/' + article.id}
                    aria-current=${active ? 'page' : undefined}
                    onClick=${props.onNavigate}
                  >
                    <span>${article.title}</span>
                    ${read ? html`<span className="read-dot" title="Read" aria-label="Read"></span>` : null}
                  </a>
                </li>`;
              })}
              <li className="side-section-all" key="__all">
                <a href=${'#/section/' + section.id} onClick=${props.onNavigate}>
                  Section overview <span aria-hidden="true">→</span>
                </a>
              </li>
            </ul>` : null}
          </div>`;
        })}
      </nav>

      <div className="sidebar-foot">
        <div className="sidebar-actions">
          <${ThemeButton} theme=${props.theme} onToggle=${props.onToggleTheme} />
          <span className="offline-note">Works offline</span>
        </div>
        <p>Bundled with Infinit Lab. Self-contained.</p>
      </div>
    </aside>`;
  }

  function Topbar(props) {
    return html`<header className="topbar">
      <button type="button" className="icon-button" onClick=${props.onOpen} aria-label="Open navigation" aria-expanded=${props.open}>
        <${IconMenu} />
      </button>
      <a className="topbar-title" href="#/" onClick=${props.onNavigate}>
        <span className="topbar-mark" aria-hidden="true"></span>
        <span>Study library</span>
      </a>
      <${ThemeButton} theme=${props.theme} onToggle=${props.onToggleTheme} />
    </header>`;
  }

  function PageHead(props) {
    return html`<header className="page-head">
      <p className="eyebrow">${props.eyebrow}</p>
      <h1>${props.title}</h1>
      <p className="lede">${props.lede}</p>
      ${props.children}
    </header>`;
  }

  function sectionRows(section) {
    var position = 0;
    return section.groups.map(function (group) {
      var list = section.articles.filter(function (article) {
        return article.group === group.id;
      });
      return {
        id: group.id,
        title: group.title,
        rows: list.map(function (article) {
          position += 1;
          return { article: article, number: position };
        })
      };
    }).filter(function (group) {
      return group.rows.length > 0;
    });
  }

  function sectionIndex(section) {
    return SECTIONS.indexOf(section) + 1;
  }

  function toneOf(section) {
    return String(sectionIndex(section));
  }

  function sectionMinutes(section) {
    return section.articles.reduce(function (sum, article) {
      return sum + writingTime(article);
    }, 0);
  }

  function sectionExamples(section) {
    return section.articles.reduce(function (sum, article) {
      return sum + article.examples.length;
    }, 0);
  }

  function Home(props) {
    var query = props.query.trim().toLowerCase();
    var lastState = useState(lastArticleHash);
    var lastHash = lastState[0];
    var lastId = lastHash.indexOf('#/article/') === 0 ? lastHash.slice(10) : '';
    var last = BY_ID[lastId];
    var results = query
      ? ARTICLES.filter(function (article) { return props.matches(article); })
      : null;
    var examples = ARTICLES.reduce(function (sum, article) {
      return sum + article.examples.length;
    }, 0);

    if (results) {
      return html`<div className="page home">
        <div className="search-wrap search-inline">
          <span className="search-icon" aria-hidden="true"><${IconSearch} /></span>
          <label className="sr-only" for="study-search-results">Search the articles</label>
          <input
            id="study-search-results"
            type="search"
            value=${props.query}
            placeholder="Search articles"
            autoComplete="off"
            spellCheck="false"
            onInput=${function (event) { props.onQuery(event.target.value); }}
          />
          <button
            type="button"
            className="search-clear"
            onClick=${function () { props.onQuery(''); }}
            aria-label="Clear the search"
          >
            <${IconClose} />
          </button>
        </div>
        <${PageHead}
          eyebrow="Search"
          title=${results.length + (results.length === 1 ? ' article' : ' articles')}
          lede=${'Matching “' + props.query.trim() + '”.'}
        />
        <div className="result-list">
          ${results.map(function (article) {
            return html`<a className="result" href=${'#/article/' + article.id}>
              <span className="result-section">${sectionOf(article).title}</span>
              <span className="result-title">${article.title}</span>
              <span className="result-sub">${article.subtitle}</span>
            </a>`;
          })}
        </div>
        ${results.length === 0 ? html`<p className="empty">No article matches that search. Try a topic such as “Laplace”, “curvature” or “eigenvalue”.</p>` : null}
      </div>`;
    }

    return html`<div className="page home">
      ${last ? html`<a className="continue-reading" href=${'#/article/' + last.id}>
        <span className="continue-label">Continue reading</span>
        <span className="continue-title">${last.title}</span>
        <span className="continue-arrow" aria-hidden="true">→</span>
      </a>` : null}
      <section className="hero">
        <p className="masthead">
          <span className="masthead-brand">Infinit Lab</span>
          <span>Mathematics</span>
          <span className="masthead-edition">${SECTIONS.length} sections · ${ARTICLES.length} articles</span>
        </p>
        <h1>The mathematics <br /><em>behind the solver.</em></h1>
        <p className="hero-lede">
          Sixty-five self-contained articles: the calculus toolkit, differential equations,
          linear algebra, geometry, discrete mathematics, and probability and statistics, each with
          the reasoning, the formulas and fully worked examples.
        </p>
        <div className="hero-stats">
          <div><strong>${ARTICLES.length}</strong><span>articles</span></div>
          <div><strong>${examples}</strong><span>worked examples</span></div>
          <div><strong>${SECTIONS.length}</strong><span>sections</span></div>
        </div>
      </section>

      <div className="atlas-intro">
        <p className="eyebrow">Contents</p>
        <p className="atlas-note">Seven shelves, from first-order equations to Markov chains. Open a shelf to read its articles, or search the whole library from the sidebar.</p>
      </div>

      <div className="atlas">
        ${SECTIONS.map(function (section) {
          var groups = section.groups.map(function (group) {
            return {
              group: group,
              list: section.articles.filter(function (article) {
                return article.group === group.id;
              }),
            };
          }).filter(function (entry) { return entry.list.length > 0; });
          return html`<section className="atlas-row" data-tone=${toneOf(section)} key=${section.id}>
            <div className="atlas-marker">
              <span className="atlas-number">${String(sectionIndex(section)).padStart(2, '0')}</span>
              <span className="atlas-rule" aria-hidden="true"></span>
            </div>
            <div className="atlas-body">
              <header className="atlas-head">
                <h2><a href=${'#/section/' + section.id}>${section.title}</a></h2>
                <p className="atlas-sub">${section.subtitle}</p>
              </header>
              <div className="atlas-groups">
                ${groups.map(function (entry) {
                  return html`<a className="atlas-group" href=${'#/section/' + section.id} key=${entry.group.id}>
                    <span className="atlas-group-title">${entry.group.title}</span>
                    <span className="atlas-group-count">${entry.list.length}</span>
                  </a>`;
                })}
              </div>
              <div className="atlas-foot">
                <span>${section.articles.length} ${section.articles.length === 1 ? 'article' : 'articles'}</span>
                <span>${sectionExamples(section)} worked ${sectionExamples(section) === 1 ? 'example' : 'examples'}</span>
                <span>${sectionMinutes(section)} min</span>
                <a className="atlas-open" href=${'#/section/' + section.id}>Open section <span aria-hidden="true">→</span></a>
              </div>
            </div>
          </section>`;
        })}
      </div>
    </div>`;
  }

  function SectionPage(props) {
    var section = props.section;
    return html`<div className="page section-page" data-tone=${toneOf(section)}>
      <nav className="crumbs" aria-label="Breadcrumb">
        <a href="#/">Study library</a><span aria-hidden="true">/</span><span>${section.title}</span>
      </nav>
      <header className="section-hero">
        <p className="section-hero-number" aria-hidden="true">${String(sectionIndex(section)).padStart(2, '0')}</p>
        <div className="section-hero-body">
          <p className="eyebrow">Shelf ${String(sectionIndex(section)).padStart(2, '0')} of ${String(SECTIONS.length).padStart(2, '0')}</p>
          <h1>${section.title}</h1>
          <p className="lede">${section.subtitle}</p>
          <p className="head-meta">
            <span>${section.articles.length} ${section.articles.length === 1 ? 'article' : 'articles'}</span>
            <span>${sectionExamples(section)} worked ${sectionExamples(section) === 1 ? 'example' : 'examples'}</span>
            <span>${sectionMinutes(section)} min</span>
          </p>
        </div>
      </header>
      <div className="section-list">
        ${sectionRows(section).map(function (group, groupIndex) {
          return html`<section className="group-block" key=${group.id}>
            <h2><span className="group-index">${String(groupIndex + 1).padStart(2, '0')}</span>${group.title}<span className="group-count">${group.rows.length}</span></h2>
            ${group.rows.map(function (row) {
              return html`<a className="article-row" href=${'#/article/' + row.article.id} key=${row.article.id}>
                <span className="article-row-index">${String(row.number).padStart(2, '0')}</span>
                <span className="article-row-main">
                  <span className="article-row-title">${row.article.title}</span>
                  <span className="article-row-sub">${row.article.subtitle}</span>
                </span>
                <span className="article-row-meta">${writingTime(row.article)} min</span>
              </a>`;
            })}
          </section>`;
        })}
      </div>
    </div>`;
  }

  var ARTICLE_SECTIONS = [
    { id: 'short-answer', label: 'Short answer' },
    { id: 'big-picture', label: 'The big picture' },
    { id: 'key-ideas', label: 'Key ideas' },
    { id: 'pitfalls', label: 'Where it goes wrong' },
    { id: 'examples', label: 'Worked examples' }
  ];

  function jumpToSection(id) {
    var target = document.getElementById(id);
    if (!target) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  function SectionHead(props) {
    return html`<div className="section-head">
      <span className="section-index" aria-hidden="true">${props.index}</span>
      <h2>${props.title}</h2>
    </div>`;
  }

  function DemoFigure(props) {
    var demo = props.demo;
    var stageRef = useRef(null);
    var controllerRef = useRef(null);
    var modeState = useState('poster');
    var mode = modeState[0];
    var setMode = modeState[1];
    var spinState = useState(false);
    var spin = spinState[0];
    var setSpin = spinState[1];

    useEffect(function () {
      var host = stageRef.current;
      var api = window.__INFINIT_SCENES__;
      if (!host || !api || !api.ids || api.ids.indexOf(demo.scene) === -1) return undefined;
      var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var controller = null;
      var observer = null;
      var cancelled = false;

      function start() {
        if (cancelled || controller) return;
        try {
          controller = api.mount(host, demo.scene, {
            params: demo.params || {},
            reducedMotion: reduce,
            onContextLost: function () {
              if (controller) controller.dispose();
              controller = null;
              controllerRef.current = null;
              setMode('poster');
            },
          });
          controllerRef.current = controller;
          host.setAttribute('data-ready', '1');
          setMode('live');
        } catch (error) {
          setMode('poster');
        }
      }

      if ('IntersectionObserver' in window) {
        observer = new IntersectionObserver(
          function (entries) {
            if (entries.some(function (entry) { return entry.isIntersecting; })) {
              start();
              observer.disconnect();
              observer = null;
            }
          },
          { rootMargin: '240px 0px' },
        );
        observer.observe(host);
      } else {
        start();
      }

      return function () {
        cancelled = true;
        if (observer) observer.disconnect();
        if (controller) controller.dispose();
        controllerRef.current = null;
        host.removeAttribute('data-ready');
        host.removeAttribute('data-live');
      };
    }, [demo.scene]);

    var live = mode === 'live';

    return html`<figure className=${'demo' + (live ? ' demo-live' : '')} data-demo=${demo.scene}>
      <div className="demo-stage">
        <div className="demo-frame" ref=${stageRef} role="img" aria-label=${demo.alt}>
          <div className="demo-poster" dangerouslySetInnerHTML=${{ __html: demo.poster }} />
        </div>
        ${live
          ? html`<div className="demo-tools">
              <button
                type="button"
                className="demo-button"
                onClick=${function () {
                  if (!controllerRef.current) return;
                  var next = !spin;
                  setSpin(next);
                  controllerRef.current.setSpin(next);
                }}
                aria-pressed=${spin}
              >${spin ? 'Stop rotation' : 'Rotate'}</button>
              <button
                type="button"
                className="demo-button"
                onClick=${function () {
                  if (controllerRef.current) controllerRef.current.reset();
                }}
              >Reset view</button>
            </div>`
          : null}
      </div>
      <figcaption className="demo-caption">
        <span className="demo-kicker">${demo.title}</span>
        <span className="demo-text">${demo.caption}</span>
        ${live ? html`<span className="demo-hint">Drag to orbit, scroll to zoom</span>` : null}
        <span className="demo-legend">
          ${demo.legend.map(function (item) {
            return html`<span className="demo-key" key=${item.label}>
              <span className=${'demo-swatch tone-' + item.tone} aria-hidden="true"></span>${item.label}
            </span>`;
          })}
        </span>
      </figcaption>
    </figure>`;
  }

  function ArticlePage(props) {
    var article = props.article;
    var section = sectionOf(article);
    var group = groupTitle(article);
    var previous = ARTICLES[article.index - 1];
    var next = ARTICLES[article.index + 1];

    return html`<article className="page article-page" data-tone=${toneOf(section)}>
      <nav className="crumbs" aria-label="Breadcrumb">
        <a href="#/">Study library</a><span aria-hidden="true">/</span>
        <a href=${'#/section/' + section.id}>${section.title}</a><span aria-hidden="true">/</span>
        <span>${group}</span>
      </nav>

      <header className="article-head">
        <p className="eyebrow">${section.title} · ${group}</p>
        <h1>${article.title}</h1>
        <p className="lede">${article.subtitle}</p>
        <div className="meta-row">
          <span className="meta-chip">${writingTime(article)} min read</span>
          <span className="meta-chip">${article.examples.length} worked ${article.examples.length === 1 ? 'example' : 'examples'}</span>
          <span className="meta-chip">${section.title}</span>
        </div>
      </header>

      <div className="article-layout">
        <aside className="article-rail">
          <span className="toc-label">On this page</span>
          <nav className="article-toc" aria-label="On this page">
            ${ARTICLE_SECTIONS.map(function (entry, index) {
              return html`<button
                type="button"
                className="toc-link"
                key=${entry.id}
                onClick=${function () { jumpToSection(entry.id); }}
              ><span className="toc-number">${String(index + 1).padStart(2, '0')}</span> ${entry.label}</button>`;
            })}
          </nav>
          <a className="rail-section" href=${'#/section/' + section.id}>
            <span>More in ${section.title}</span>
            <span aria-hidden="true">→</span>
          </a>
        </aside>

        <div className="article-body">
          <section className="short-answer" id="short-answer">
            <h2><span className="section-index" aria-hidden="true">01</span>Short answer</h2>
            <p><${Rich} value=${article.shortAnswer} /></p>
          </section>

          <${Formula} math=${article.shortMath} tone="lead" />

          ${article.demo && article.demo.placement === 'after-theory'
            ? html`<${DemoFigure} demo=${article.demo} />`
            : null}

          <section className="prose-block" id="big-picture">
            <${SectionHead} index="02" title="The big picture" />
            <div className="prose">
              ${article.theory.map(function (paragraph, index) {
                return html`<p key=${index} className=${index === 0 ? 'prose-lead' : ''}><${Rich} value=${paragraph} /></p>`;
              })}
            </div>
          </section>

          <section className="prose-block ideas-block" id="key-ideas">
            <${SectionHead} index="03" title="Key ideas" />
            <ol className="ideas">
              ${article.keyIdeas.map(function (idea, index) {
                return html`<li key=${index}><span className="idea-number">${index + 1}</span>
                  <span><${Rich} value=${idea} /></span>
                </li>`;
              })}
            </ol>
          </section>

          <section className="pitfalls" id="pitfalls">
            <${SectionHead} index="04" title="Where it goes wrong" />
            <p><${Rich} value=${article.pitfalls} /></p>
          </section>

          <section className="examples" id="examples">
            <${SectionHead} index="05" title="Worked examples" />
            ${article.examples.map(function (example, index) {
              var after = article.demo && article.demo.placement === 'after-example:' + index;
              return html`<${React.Fragment} key=${index}>
                <div className="example">
                  <div className="example-head">
                    <span className="example-number">${String(index + 1).padStart(2, '0')}</span>
                    <h3>Example ${index + 1}</h3>
                  </div>
                  <div className="example-part">
                    <span className="part-label">Problem</span>
                    <p className="example-problem"><${Rich} value=${example.problem} /></p>
                  </div>
                  <div className="example-answer">
                    <span className="label">Answer</span>
                    <p><${Rich} value=${example.answer} /></p>
                    <${Formula} math=${example.answerMath} />
                    ${example.tryExpr ? html`<${TryInInfinit} expr=${example.tryExpr} />` : null}
                  </div>
                  <div className="example-solution">
                    <span className="part-label">Solution</span>
                    <ol className="steps">
                      ${example.steps.map(function (step, stepIndex) {
                        return html`<li key=${stepIndex}>
                          <div className="step-title"><${Rich} value=${step.title} /></div>
                          <div className="step-detail"><${Rich} value=${step.detail} /></div>
                          ${step.math ? html`<${Formula} math=${step.math} tone="step" />` : null}
                        </li>`;
                      })}
                    </ol>
                  </div>
                </div>
                ${after ? html`<${DemoFigure} demo=${article.demo} />` : null}
              <//>`;
            })}
          </section>

          ${article.links && article.links.length
            ? html`<section className="related">
                <h2>Related tools in Infinit Lab</h2>
                <div className="tags">
                  ${article.links.map(function (link) {
                    return html`<span className="tag" key=${link.label}>${link.label}</span>`;
                  })}
                </div>
              </section>`
            : null}

          <nav className="article-nav" aria-label="Article navigation">
            ${previous
              ? html`<a className="article-nav-link previous" href=${'#/article/' + previous.id}>
                  <span className="nav-label"><${IconArrowLeft} /> Previous</span>
                  <span className="nav-title">${previous.title}</span>
                </a>`
              : html`<span></span>`}
            ${next
              ? html`<a className="article-nav-link next" href=${'#/article/' + next.id}>
                  <span className="nav-label">Next <${IconArrowRight} /></span>
                  <span className="nav-title">${next.title}</span>
                </a>`
              : html`<span></span>`}
          </nav>
        </div>
      </div>
    </article>`;
  }

  function NotFound() {
    return html`<div className="page">
      <${PageHead} eyebrow="Not found" title="That article is not in this edition." lede="Choose a topic from the library instead." />
      <p><a className="text-link" href="#/">Back to the study library</a></p>
    </div>`;
  }

  function App() {
    var routeState = useState(parseRoute);
    var route = routeState[0];
    var setRoute = routeState[1];
    var themeState = useState(readTheme);
    var theme = themeState[0];
    var setTheme = themeState[1];
    var queryState = useState('');
    var query = queryState[0];
    var setQuery = queryState[1];
    var navState = useState(false);
    var navOpen = navState[0];
    var setNavOpen = navState[1];
    var searchRef = useRef(null);
    var readState = useState(readVisitedArticles);
    var read = readState[0];
    var setRead = readState[1];
    var openState = useState(function () {
      var open = new Set();
      if (route.kind === 'article' && BY_ID[route.id]) {
        open.add(BY_ID[route.id].section);
      } else if (route.kind === 'section') {
        open.add(route.id);
      }
      return open;
    });
    var openSections = openState[0];
    var setOpenSections = openState[1];

    useEffect(function () {
      document.documentElement.dataset.theme = theme;
      try {
        localStorage.setItem('infinit-study-theme', theme);
      } catch (error) {
        /* ignore */
      }
    }, [theme]);

    useEffect(function () {
      function onHash() {
        setRoute(parseRoute());
        setNavOpen(false);
      }
      window.addEventListener('hashchange', onHash);
      return function () {
        window.removeEventListener('hashchange', onHash);
      };
    }, []);

    useEffect(function () {
      var sectionId = null;
      if (route.kind === 'article' && BY_ID[route.id]) {
        sectionId = BY_ID[route.id].section;
      } else if (route.kind === 'section') {
        sectionId = route.id;
      }
      if (!sectionId) return;
      setOpenSections(function (previous) {
        if (previous.has(sectionId)) return previous;
        var next = new Set(previous);
        next.add(sectionId);
        return next;
      });
    }, [route.kind, route.id]);

    function toggleSection(id) {
      setOpenSections(function (previous) {
        var next = new Set(previous);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return next;
      });
    }

    useEffect(function () {
      function onAppTheme(event) {
        var value = event && event.detail === 'dark' ? 'dark' : 'light';
        setTheme(value);
      }
      window.addEventListener('infinit:theme', onAppTheme);
      return function () {
        window.removeEventListener('infinit:theme', onAppTheme);
      };
    }, []);

    useEffect(function () {
      document.body.classList.toggle('nav-open', navOpen);
      return function () {
        document.body.classList.remove('nav-open');
      };
    }, [navOpen]);

    useEffect(function () {
      function onKey(event) {
        if (event.key === 'Escape') setNavOpen(false);
        var target = event.target;
        var typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
        if (event.key === '/' && !typing) {
          event.preventDefault();
          setNavOpen(true);
          window.setTimeout(function () {
            if (searchRef.current) searchRef.current.focus();
          }, 30);
        }
      }
      window.addEventListener('keydown', onKey);
      return function () {
        window.removeEventListener('keydown', onKey);
      };
    }, []);

    useEffect(function () {
      var title = 'Study library · Infinit Lab';
      if (route.kind === 'article' && BY_ID[route.id]) {
        title = BY_ID[route.id].title + ' · Infinit Lab';
      } else if (route.kind === 'section' && SECTION_BY_ID[route.id]) {
        title = SECTION_BY_ID[route.id].title + ' · Infinit Lab';
      }
      document.title = title;
    }, [route]);

    useEffect(function () {
      if (route.kind !== 'article') {
        window.scrollTo({ top: 0, behavior: 'auto' });
        return undefined;
      }
      var id = route.id;
      if (STUDY) STUDY.markRead(id);
      setRead(readVisitedArticles());

      var saved = STUDY ? STUDY.readScroll(id) : 0;
      var restore = window.setTimeout(function () {
        if (saved > 0) window.scrollTo({ top: saved, behavior: 'auto' });
      }, 30);

      var timer = null;
      function onScroll() {
        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          if (STUDY) STUDY.saveScroll(id, window.scrollY);
          timer = null;
        }, 220);
      }
      window.addEventListener('scroll', onScroll, { passive: true });
      return function () {
        window.clearTimeout(restore);
        if (timer) {
          window.clearTimeout(timer);
          if (STUDY) STUDY.saveScroll(id, window.scrollY);
        }
        window.removeEventListener('scroll', onScroll);
      };
    }, [route.kind, route.id]);

    var normalized = query.trim().toLowerCase();
    var matches = useMemo(function () {
      return function (article) {
        if (!normalized) return true;
        return article.search.indexOf(normalized) !== -1;
      };
    }, [normalized]);

    function navigate() {
      setNavOpen(false);
    }

    var content = null;
    if (route.kind === 'article' && BY_ID[route.id]) {
      content = html`<${ArticlePage} article=${BY_ID[route.id]} />`;
    } else if (route.kind === 'section' && SECTION_BY_ID[route.id]) {
      content = html`<${SectionPage} section=${SECTION_BY_ID[route.id]} />`;
    } else if (route.kind === 'home') {
      content = html`<${Home} query=${query} matches=${matches} onQuery=${setQuery} />`;
    } else {
      content = html`<${NotFound} />`;
    }

    return html`<div className=${'shell' + (navOpen ? ' nav-open' : '')}>
      <a className="skip-link" href="#main">Skip to content</a>
      <${Sidebar}
        route=${route}
        query=${query}
        onQuery=${setQuery}
        matches=${matches}
        searchRef=${searchRef}
        read=${read}
        openSections=${openSections}
        onToggleSection=${toggleSection}
        onNavigate=${navigate}
        onClose=${function () { setNavOpen(false); }}
        theme=${theme}
        onToggleTheme=${function () { setTheme(theme === 'dark' ? 'light' : 'dark'); }}
      />
      <button type="button" className="scrim" aria-label="Close navigation" onClick=${function () { setNavOpen(false); }}></button>
      <div className="main">
        <${Topbar}
          open=${navOpen}
          onOpen=${function () { setNavOpen(true); }}
          onNavigate=${navigate}
          theme=${theme}
          onToggleTheme=${function () { setTheme(theme === 'dark' ? 'light' : 'dark'); }}
        />
        <main id="main" className="main-content">
          ${content}
        </main>
        <footer className="site-foot">
          <span className="foot-mark" aria-hidden="true"></span>
          <p>Infinit Lab · Study library</p>
          <p className="foot-note">Self-contained · works offline</p>
        </footer>
      </div>
    </div>`;
  }

  ReactDOM.render(html`<${App} />`, document.getElementById('root'));
})();
