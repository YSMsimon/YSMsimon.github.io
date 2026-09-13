console.log('%cCopyright © 2026 YSMsimon',
    'background-color: #ff00ff; color: white; font-size: 24px; font-weight: bold; padding: 10px;'
);
console.log('%c   /\\_/\\', 'color: #8B4513; font-size: 20px;');
console.log('%c  ( o.o )', 'color: #8B4513; font-size: 20px;');
console.log(' %c  > ^ <', 'color: #8B4513; font-size: 20px;');
console.log('  %c /  ~ \\', 'color: #8B4513; font-size: 20px;');
console.log('  %c/______\\', 'color: #8B4513; font-size: 20px;');

const GITHUB_USERNAME = "YSMsimon";
const SPONSOR_WALLET = "0xbf5676418fc5eb3a1bb0b8b9104d3b30d57419a6";
const SPONSOR_USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
let sponsorWidgetLoading;
let sponsorWidgetOpen = false;

document.addEventListener('contextmenu', function (event) {
    event.preventDefault();
});

function handlePress(event) {
    this.classList.add('pressed');
}

function handleRelease(event) {
    this.classList.remove('pressed');
}

function handleCancel(event) {
    this.classList.remove('pressed');
}

var buttons = document.querySelectorAll('.projectItem');
buttons.forEach(function (button) {
    button.addEventListener('mousedown', handlePress);
    button.addEventListener('mouseup', handleRelease);
    button.addEventListener('mouseleave', handleCancel);
    button.addEventListener('touchstart', handlePress);
    button.addEventListener('touchend', handleRelease);
    button.addEventListener('touchcancel', handleCancel);
});

function toggleClass(selector, className) {
    var elements = document.querySelectorAll(selector);
    elements.forEach(function (element) {
        element.classList.toggle(className);
    });
}

function pop(imageURL) {
    var tcMainElement = document.querySelector(".tc-img");
    if (imageURL) {
        tcMainElement.src = imageURL;
    }
    toggleClass(".tc-main", "active");
    toggleClass(".tc", "active");
}

function showSponsorAddress() {
    window.prompt(
        "Support Simon\nNetwork: Base\nToken: USDC\n\nSend only on Base. Copy the receiving address below:",
        SPONSOR_WALLET
    );
}

function loadSponsorWidget() {
    if (window.DePayWidgets) return Promise.resolve(window.DePayWidgets);
    if (sponsorWidgetLoading) return sponsorWidgetLoading;
    sponsorWidgetLoading = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        const fail = () => {
            clearTimeout(timeout);
            script.remove();
            sponsorWidgetLoading = undefined;
            reject(new Error('Unable to load the donation widget.'));
        };
        const timeout = setTimeout(fail, 15000);
        script.src = './static/vendor/depay/widgets-13.0.45.js';
        script.async = true;
        script.onerror = fail;
        script.onload = () => {
            clearTimeout(timeout);
            if (window.DePayWidgets) resolve(window.DePayWidgets);
            else fail();
        };
        document.head.appendChild(script);
    });
    return sponsorWidgetLoading;
}

async function popWallet() {
    if (sponsorWidgetOpen) return;
    sponsorWidgetOpen = true;
    const button = document.getElementById('sponsor-button');
    const tip = button.querySelector('.iconTip');
    button.setAttribute('aria-busy', 'true');
    tip.textContent = 'Loading…';
    const reset = () => {
        sponsorWidgetOpen = false;
        button.focus();
    };
    try {
        const widgets = await loadSponsorWidget();
        const mounted = await widgets.Payment({
            title: 'Support Simon',
            // Unmanaged open-source configuration: no integration, fee, fee2,
            // or protocolFee. No DePay platform deduction is configured.
            accept: [{ blockchain: 'base', token: SPONSOR_USDC_BASE, receiver: SPONSOR_WALLET }],
            amount: { start: 5, min: 1, step: 1 },
            currency: 'USD',
            closed: reset,
            style: { colors: { primary: '#245ccd', buttonText: '#ffffff' } }
        });
        if (!mounted) throw new Error('Unable to open the donation widget.');
    } catch (error) {
        reset();
        showSponsorAddress();
    } finally {
        button.removeAttribute('aria-busy');
        tip.textContent = 'Sponsor';
    }
}

var tc = document.getElementsByClassName('tc');
var tc_main = document.getElementsByClassName('tc-main');
tc[0].addEventListener('click', function (event) {
    pop();
});
tc_main[0].addEventListener('click', function (event) {
    event.stopPropagation();
});



function setCookie(name, value, days) {
    var expires = "";
    if (days) {
        var date = new Date();
        date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
        expires = "; expires=" + date.toUTCString();
    }
    document.cookie = name + "=" + value + expires + "; path=/";
}

function getCookie(name) {
    var nameEQ = name + "=";
    var cookies = document.cookie.split(';');
    for (var i = 0; i < cookies.length; i++) {
        var cookie = cookies[i];
        while (cookie.charAt(0) == ' ') {
            cookie = cookie.substring(1, cookie.length);
        }
        if (cookie.indexOf(nameEQ) == 0) {
            return cookie.substring(nameEQ.length, cookie.length);
        }
    }
    return null;
}















document.addEventListener('DOMContentLoaded', function () {






    var html = document.querySelector('html');
    var themeState = getCookie("themeState") || "Light";



    function changeTheme(theme) {
        document.getElementById('tanChiShe').src = './static/svg/github-contribution-grid-snake-' + theme + '.svg';
        html.dataset.theme = theme;
        setCookie("themeState", theme, 365);
        themeState = theme;
    }







    var Checkbox = document.getElementById('myonoffswitch')
    Checkbox.addEventListener('change', function () {
        if (themeState == "Dark") {
            changeTheme("Light");
        } else if (themeState == "Light") {
            changeTheme("Dark");
        } else {
            changeTheme("Dark");
        }
    });



    if (themeState == "Dark") {
        Checkbox.checked = false;
    }

    changeTheme(themeState);

















   

    //var fpsElement = document.createElement('div');
    //fpsElement.id = 'fps';
    //fpsElement.style.zIndex = '10000';
    //fpsElement.style.position = 'fixed';
    //fpsElement.style.left = '0';
    //document.body.insertBefore(fpsElement, document.body.firstChild);

    //var showFPS = (function () {
        //var requestAnimationFrame = window.requestAnimationFrame ||
            //window.webkitRequestAnimationFrame ||
            //window.mozRequestAnimationFrame ||
            //window.oRequestAnimationFrame ||
            //window.msRequestAnimationFrame ||
            //function (callback) {
                //window.setTimeout(callback, 1000 / 60);
            //};

        //var fps = 0,
            //last = Date.now(),
            //offset, step, appendFps;

        //step = function () {
            //offset = Date.now() - last;
            //fps += 1;

            //if (offset >= 1000) {
                //last += offset;
                //appendFps(fps);
                //fps = 0;
            //}

            //requestAnimationFrame(step);
        //};

        //appendFps = function (fpsValue) {
            //fpsElement.textContent = 'FPS: ' + fpsValue;
        //};

        //step();
    //})();
    
    
    
    //pop('./static/img/tz.jpg')
    
    
    
});





var pageLoading = document.querySelector("#zyyo-loading");
window.addEventListener('load', function() {
    setTimeout(function () {
        pageLoading.style.opacity = '0';
    }, 100);
});
