// Entry point for every page. Loaded as <script type="module" src="main.js">.
import { icon } from './assets.js';
import { initNavigation, fillIcons } from './navigation.js';
import { initDashboard } from './dashboard.js';
import { COMPONENT_GROUPS, TEAM } from './components-data.js';

const page = document.body.dataset.page;

fillIcons(document);
initNavigation();

if (page === 'components') {
  document.getElementById('components-root').innerHTML = COMPONENT_GROUPS.map((g) => `
    <section class="section-block" aria-labelledby="g-${g.title.replace(/\W+/g, '-')}">
      <h2 class="group-title" id="g-${g.title.replace(/\W+/g, '-')}">${g.title}</h2>
      <ul class="grid grid-2">
        ${g.items.map((it) => `
          <li class="card comp-card">
            <div class="comp-icon">${icon(it.icon)}</div>
            <div>
              <h3>${it.name}</h3>
              <p class="text-sm"><span class="label inline">Function</span> ${it.role}</p>
              <p class="text-sm muted"><span class="label inline">Connection</span> ${it.links}</p>
            </div>
          </li>`).join('')}
      </ul>
    </section>`).join('');
}

if (page === 'about') {
  document.getElementById('team-root').innerHTML = TEAM.map((m) => `
    <li class="card"><p class="semibold">${m.name}</p><p class="label mt">NRP ${m.nrp}</p></li>`).join('');
}

if (page === 'dashboard') initDashboard();
