(function() {
  'use strict';

  // --------------------------------------------------------------------------
  // APPLICATION STATE
  // --------------------------------------------------------------------------
  var state = {
    currentStotra: 'vishnu', // 'vishnu' or 'lalitha'
    verseIndex: 0,
    lineIndex: 0
  };

  // --------------------------------------------------------------------------
  // DOM REFERENCES
  // --------------------------------------------------------------------------
  var elSanskrit = document.getElementById('sanskrit-display');
  var elEnglish = document.getElementById('english-display');
  var elProgress = document.getElementById('progress-indicator');
  var elWorkspace = document.getElementById('content-view');
  var btnNext = document.getElementById('btn-next');
  var btnPrev = document.getElementById('btn-prev');
  var tabVishnu = document.getElementById('tab-vishnu');
  var tabLalitha = document.getElementById('tab-lalitha');

  // --------------------------------------------------------------------------
  // HELPER FUNCTIONS
  // --------------------------------------------------------------------------
  
  // Get active stotra array
  function getActiveData() {
    if (state.currentStotra === 'lalitha') {
      return window.LALITHA_DATA;
    }
    return window.VISHNU_DATA;
  }

  // Load state from localStorage
  function loadPersistedState() {
    try {
      var savedStotra = localStorage.getItem('sahasranama_stotra');
      var savedVerse = localStorage.getItem('sahasranama_verse');
      var savedLine = localStorage.getItem('sahasranama_line');
      
      if (savedStotra) {
        state.currentStotra = savedStotra;
      }
      if (savedVerse) {
        state.verseIndex = parseInt(savedVerse, 10) || 0;
      }
      if (savedLine) {
        state.lineIndex = parseInt(savedLine, 10) || 0;
      }
    } catch (e) {
      console.warn('Could not load state from localStorage:', e);
    }
  }

  // Save state to localStorage
  function persistState() {
    try {
      localStorage.setItem('sahasranama_stotra', state.currentStotra);
      localStorage.setItem('sahasranama_verse', state.verseIndex.toString());
      localStorage.setItem('sahasranama_line', state.lineIndex.toString());
    } catch (e) {
      console.warn('Could not save state to localStorage:', e);
    }
  }

  // Update UI DOM elements to reflect current state
  function renderDOM() {
    var data = getActiveData();
    if (!data || data.length === 0) return;

    // Boundary check for verse index
    if (state.verseIndex < 0) {
      state.verseIndex = data.length - 1;
    } else if (state.verseIndex >= data.length) {
      state.verseIndex = 0;
    }

    var verseObj = data[state.verseIndex];
    var lines = verseObj.lines;

    // Boundary check for line index
    if (state.lineIndex < 0) {
      state.lineIndex = lines.length - 1;
    } else if (state.lineIndex >= lines.length) {
      state.lineIndex = 0;
    }

    var lineObj = lines[state.lineIndex];

    // Set Text Content
    elSanskrit.textContent = lineObj.sanskrit;
    elEnglish.textContent = lineObj.english;

    // Update Progress Indicator
    // Format: "Verse 10 • Line 2 of 2"
    var progressText = 'Verse ' + verseObj.verse + ' • Line ' + (state.lineIndex + 1);
    elProgress.textContent = progressText;

    // Update Tabs active state
    if (state.currentStotra === 'vishnu') {
      tabVishnu.className = 'tab-btn active';
      tabVishnu.setAttribute('aria-selected', 'true');
      tabVishnu.setAttribute('tabindex', '0');
      
      tabLalitha.className = 'tab-btn';
      tabLalitha.setAttribute('aria-selected', 'false');
      tabLalitha.setAttribute('tabindex', '-1');
    } else {
      tabLalitha.className = 'tab-btn active';
      tabLalitha.setAttribute('aria-selected', 'true');
      tabLalitha.setAttribute('tabindex', '0');
      
      tabVishnu.className = 'tab-btn';
      tabVishnu.setAttribute('aria-selected', 'false');
      tabVishnu.setAttribute('tabindex', '-1');
    }
  }

  // Transition wrapper using View Transitions API (with fallback)
  function transitionUpdate(updateCallback, direction) {
    if (!document.startViewTransition) {
      updateCallback();
      return;
    }
    
    document.startViewTransition({
      update: updateCallback,
      types: [direction]
    });
  }

  // --------------------------------------------------------------------------
  // NAVIGATION LOGIC
  // --------------------------------------------------------------------------
  
  function goNext() {
    var data = getActiveData();
    var verseObj = data[state.verseIndex];
    
    transitionUpdate(function() {
      state.lineIndex++;
      if (state.lineIndex >= verseObj.lines.length) {
        state.lineIndex = 0;
        state.verseIndex++;
        if (state.verseIndex >= data.length) {
          state.verseIndex = 0;
        }
      }
      renderDOM();
      persistState();
    }, 'forward');
  }

  function goPrev() {
    var data = getActiveData();
    
    transitionUpdate(function() {
      state.lineIndex--;
      if (state.lineIndex < 0) {
        state.verseIndex--;
        if (state.verseIndex < 0) {
          state.verseIndex = data.length - 1;
        }
        var prevVerseObj = data[state.verseIndex];
        state.lineIndex = prevVerseObj.lines.length - 1;
      }
      renderDOM();
      persistState();
    }, 'backward');
  }

  function setStotra(stotraName) {
    if (state.currentStotra === stotraName) return;

    transitionUpdate(function() {
      state.currentStotra = stotraName;
      state.verseIndex = 0;
      state.lineIndex = 0;
      renderDOM();
      persistState();
    }, 'forward');
  }

  // --------------------------------------------------------------------------
  // EVENT LISTENERS & INITIALIZATION
  // --------------------------------------------------------------------------
  
  // Click on workspace or Next button goes forward
  elWorkspace.addEventListener('click', function(e) {
    // Avoid clicking on controls breaking standard navigation
    if (e.target.closest('.control-btn') || e.target.closest('.stotra-tabs')) {
      return;
    }
    goNext();
  });
  
  btnNext.addEventListener('click', goNext);
  btnPrev.addEventListener('click', goPrev);

  // Tab Selection Event Listeners
  tabVishnu.addEventListener('click', function() {
    setStotra('vishnu');
  });
  tabLalitha.addEventListener('click', function() {
    setStotra('lalitha');
  });

  // Keyboard navigation
  window.addEventListener('keydown', function(e) {
    // Spacebar (32) or Right Arrow (39) to go forward
    if (e.keyCode === 32 || e.keyCode === 39) {
      // Prevent default browser spacebar scroll action
      if (e.target.tagName !== 'BUTTON') {
        e.preventDefault();
      }
      goNext();
    }
    // Left Arrow (37) to go backward
    else if (e.keyCode === 37) {
      goPrev();
    }
  });

  // Initialize
  function init() {
    loadPersistedState();
    renderDOM();
    // Auto-focus workspace on load so keyboard shortcuts work immediately
    if (elWorkspace) {
      elWorkspace.focus();
    }
  }

  // Run on page load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
