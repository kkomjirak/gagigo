import {el} from '../format.js';import {paymentPanel} from '../components/payment-panel.js';
export function render(v){return el('article',{'data-screen':'payment'},el('h1',{tabindex:'-1'},'안전하게, 거래 잠금'),paymentPanel(v));}
