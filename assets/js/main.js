document.addEventListener('DOMContentLoaded', function(){
    class LipsumApp{
        constructor(config){
            // range slider config
            this.rangeConfig = {
                'word': {min: 1, max: 99},
                'sentence': {min: 1, max: 15},
                'paragraph': {min: 1, max: 10},
                'list': {min: 1, max: 10},
                'character': {min: 1, max: 1000},
            };

            // options (to save to storage)
            const defaultRangeQuantity = {
                'word': 5, 'sentence': 3, 'paragraph': 2, 'list': 3, 'character': 100,
            };
            this.options = {
                ...{
                    dev: false,
                    type: 'word',
                    rangeQuantity: defaultRangeQuantity,
                    hasPrefix: false,
                    isAutoCopy: false,
                    textTransform: 'capitalizeFirstWordInSentence',
                    onChange: () => {
                    },
                    onOptionsUpdate: () => {
                    },
                    onAfterInit: () => {
                    }
                }, ...config
            };
            // settings saved by older versions have no entry for newer types
            this.options.rangeQuantity = {...defaultRangeQuantity, ...(config && config.rangeQuantity)};
            if(!this.rangeConfig[this.options.type]) this.options.type = 'word';

            this.value = '';
            this.range = document.querySelector('input[data-quantity]');
            this.numberInput = document.querySelector('input[data-quantity-number]');
            this.buttonCopySlug = document.querySelector('[data-copy-slug]');
            this.buttonCopyText = document.querySelector('[data-copy-text]');
            this.outputLength = document.querySelector('[data-output-length]');
            this.output = document.querySelector('[data-output]');
            this.outputWrapper = document.querySelector('.output-wrapper');

            // controllers
            this.control = {
                quantity: rangeSlider(this.range, {
                    hasArrows: true, onChange: data => {
                        this.options.rangeQuantity[this.options.type] = data.val;
                        this.numberInput.value = data.val;

                        this.triggerOptionsUpdateEvent();
                        this.updateRangeSlider(data.val);
                        this.generate();
                    }
                }), type: buttonGroupEffect(document.querySelector('.btn-group.is-indicator'), {
                    onChange: data => {
                        this.options.type = data.type;

                        this.triggerOptionsUpdateEvent();
                        this.updateRangeSlider();
                        this.generate();
                    }
                }), checkboxes: checkboxes(document.querySelectorAll('[data-checkbox]'), {
                    onChange: data => {
                        switch(data.checkbox){
                            case 'prefix':
                                this.options.hasPrefix = data.isChecked;
                                this.generate();
                                break;
                            case 'auto-copy':
                                this.options.isAutoCopy = data.isChecked;
                                break;
                        }

                        this.triggerOptionsUpdateEvent();
                    }
                }),
                textTransform: dropdownControl(document.querySelector('[data-text-transform]'), {
                    onChange: data => {
                        this.options.textTransform = data;

                        this.triggerOptionsUpdateEvent();
                        this.generate();
                    }
                })
            };

            // init
            this.init();
        }

        init(){
            if(this.options.dev) console.log('init', this.options);

            // button > copy text
            this.buttonCopyText.addEventListener('click', () => {
                copyValueToClipboard(this.output.innerHTML);
                const quantity = this.control.quantity.val();
                const type = this.control.type.getType();
                const text = `Copied ${quantity} ${type === 'list' ? 'list item' : type}${quantity > 1 ? 's' : ''} 🧡`;
                this.showToast(text);
            });

            // button > copy slug (type:word)
            this.buttonCopySlug.addEventListener('click', () => {
                copyValueToClipboard(stringToSlug(this.output.innerHTML));
                this.showToast('Slug copied 🧡');
            });


            // number input: type an exact quantity
            const range = this.range.closest('.range-slider');
            range.appendChild(this.numberInput);
            this.numberInput.hidden = false;
            const applyNumber = () => {
                const config = this.rangeConfig[this.options.type];
                const value = parseInt(this.numberInput.value);
                if(isNaN(value)) return;
                const clamped = Math.min(config.max, Math.max(config.min, value));
                if(clamped !== this.control.quantity.val()){
                    this.control.quantity.set(clamped);
                }
            };
            this.numberInput.addEventListener('input', () => {
                const value = parseInt(this.numberInput.value);
                const config = this.rangeConfig[this.options.type];
                if(!isNaN(value) && value >= config.min && value <= config.max) applyNumber();
            });
            this.numberInput.addEventListener('change', () => {
                applyNumber();
                this.numberInput.value = this.control.quantity.val();
            });

            // update range slider
            this.updateRangeSlider();

            // update type
            this.control.type.set(this.options.type);

            // update checkbox prefix (no trigger generate)
            this.control.checkboxes.set('prefix', this.options.hasPrefix, false);
            this.control.checkboxes.set('auto-copy', this.options.isAutoCopy, false);

            // update text transform (also generate)
            this.control.textTransform.set(this.options.textTransform);

            // event > after init
            this.options.onAfterInit(this.options);
        }

        updateRangeSlider(number = this.options.rangeQuantity[this.options.type]){
            if(this.options.dev) console.log('updateRangeSlider', number);

            // update range slider
            if(this.rangeConfig[this.options.type]){
                this.range.setAttribute('min', this.rangeConfig[this.options.type].min);
                this.range.setAttribute('max', this.rangeConfig[this.options.type].max);
                this.numberInput.setAttribute('min', this.rangeConfig[this.options.type].min);
                this.numberInput.setAttribute('max', this.rangeConfig[this.options.type].max);
                this.control.quantity.updateLabels();
            }

            // update quantity
            this.control.quantity.set(number, false);
            this.numberInput.value = number;
        }

        generate(){
            this.value = Lipsum.get({
                ...this.options,
                quantity: this.options.rangeQuantity[this.options.type]
            });

            // set output
            this.output.innerHTML = this.value;

            // update length
            this.outputLength.textContent = this.value.length;

            // event > onChange
            this.options.onChange(this.options);

            if(this.options.dev) console.log('generated', this.options);
        }

        showToast(text){
            toast({text: text, wrapper: this.outputWrapper});
        }

        triggerOptionsUpdateEvent(){
            // update copy buttons
            if(this.options.type === 'word'){
                this.buttonCopySlug.classList.remove('disabled');
            }else{
                this.buttonCopySlug.classList.add('disabled');
            }

            this.options.onOptionsUpdate(this.options);
        }
    }

    // detect
    const isExtension = typeof chrome !== 'undefined' && typeof chrome.storage !== 'undefined';
    document.body.classList.add(isExtension ? 'is-extension' : 'is-web');

    // load settings from storage
    const browserStorage = new MyStorage('lipsum-generator');

    // init app
    const app = new LipsumApp({
        ...browserStorage.get(), dev: false,
        onOptionsUpdate: data => {
            browserStorage.set(data);
        },
        onAfterInit: data => {
            setTimeout(() => {
                document.querySelector('.app-body.loading').classList.remove('loading');

                if(isExtension && data.isAutoCopy){
                    document.querySelector('[data-copy-text]').click();
                }
            }, 300);
        }
    });
});