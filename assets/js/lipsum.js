/**!
 * Lipsum Generator v4.1.0
 * https://github.com/phucbm/lipsum-generator
 * MIT License - Copyright (c) 2026 @phucbm
 */
;(function(Lipsum){
    class LipsumCore{
        constructor(config){
            this.types = ['word', 'sentence', 'paragraph', 'list', 'character'];
            this.defaultQuantity = {
                'word': 5,
                'sentence': 3,
                'paragraph': 2,
                'list': 3,
                'character': 100
            };
            this.typeRandomRange = {
                'word': {},
                'sentence': {from: 6, to: 12}, // words in each sentence
                'paragraph': {from: 4, to: 8}, // sentences in each paragraph
                'list': {from: 1, to: 3}, // sentences in each item
            };

            this.options = {
                ...{
                    sourceString: 'lorem ipsum dolor sit amet consectetur adipiscing elit integer nec odio praesent libero sed cursus ante dapibus diam nisi nulla quis sem at nibh elementum imperdiet duis sagittis mauris fusce tellus augue semper porta massa vestibulum lacinia arcu eget class aptent taciti sociosqu ad litora torquent per conubia nostra inceptos himenaeos curabitur sodales ligula in dignissim nunc tortor pellentesque aenean quam scelerisque maecenas mattis convallis tristique proin ut vel egestas porttitor morbi lectus risus iaculis suscipit luctus non ac turpis aliquet metus ullamcorper tincidunt euismod quisque volutpat condimentum velit nam urna neque a facilisi fringilla suspendisse potenti feugiat mi consequat sapien etiam ultrices justo eu magna lacus vitae pharetra auctor interdum primis faucibus orci et posuere cubilia curae molestie dui blandit congue pede facilisis laoreet donec viverra malesuada enim est pulvinar sollicitudin cras id nisl felis venenatis commodo ultricies accumsan pretium fermentum nullam purus aliquam mollis vivamus consectetuer si leo eros maximus gravida erat letius ex hendrerit lobortis tempus rutrum efficitur phasellus natoque penatibus magnis dis parturient montes nascetur ridiculus mus vehicula bibendum vulputate dictum finibus eleifend rhoncus placerat tempor ornare hac habitasse platea dictumst habitant senectus netus fames',
                    prefixString: 'Lorem ipsum dolor sit amet',
                    type: 'word', // default type
                    quantity: this.defaultQuantity[config.type],
                    textTransform: 'capitalizeFirstWordInSentence'
                }, ...config
            };

            this.sourceArray = parseString(this.options.sourceString);
        }

        /**
         * Get array of word|sentence|paragraph
         * @param type
         * @param quantity
         * @returns {*}
         */
        getArray(type = this.options.type, quantity = this.options.quantity){
            if(!this.types.includes(type)){
                console.warn(`[${type}] is not supported!`);
                return;
            }
            const result = [];

            switch(type){
                case "word":
                    let word = '';
                    while(result.length < quantity){
                        word = this.sourceArray[random(0, this.sourceArray.length - 1)];
                        if(!result.includes(word)){
                            result.push(word);
                        }
                    }
                    break;
                case "sentence":
                    while(result.length < quantity){
                        result.push(this.getArray('word', random(this.typeRandomRange[type].from, this.typeRandomRange[type].to)));
                    }
                    break;
                case "paragraph":
                    while(result.length < quantity){
                        result.push(this.getArray('sentence', random(this.typeRandomRange[type].from, this.typeRandomRange[type].to)));
                    }
                    break;
                case "list":
                    while(result.length < quantity){
                        result.push(this.getArray('sentence', random(this.typeRandomRange[type].from, this.typeRandomRange[type].to)));
                    }
                    break;
            }

            return result;
        }


        /**
         * Get string from array of word|sentence|paragraph
         * @param type
         * @param quantity
         * @param array
         * @returns {string}
         */
        getString(type = this.options.type, quantity = this.options.quantity, array = []){
            array = array.length ? array : this.getArray(type, quantity);
            let string = '';

            switch(type){
                case "word":
                    for(const word of array) string += word + ' ';
                    if(this.options.textTransform === 'capitalizeFirstWordInSentence'){
                        string = capitalizeFirstLetter(string);
                    }
                    break;
                case "sentence":
                    for(let wordsArray of array){
                        let value = this.getString("word", null, wordsArray);
                        if(this.options.textTransform === 'capitalizeFirstWordInSentence'){
                            value = capitalizeFirstLetter(value);
                        }
                        string += value + '. ';
                    }
                    break;
                case "paragraph":
                    for(const sentencesArray of array){
                        string += this.getString("sentence", null, sentencesArray) + '\n\n';
                    }
                    break;
                case "list":
                    string += '<ul>';
                    for(const sentencesArray of array){
                        string += `<li>${this.getString("sentence", null, sentencesArray)}</li>`;
                    }
                    string += '</ul>';
                    break;
            }

            // remove the last white space
            string = string.trim();

            return string;
        }


        /**
         * Get a string of exactly `count` characters (spaces and punctuation included),
         * made of whole words and ending with a period.
         * @param count
         * @returns {string}
         */
        getByLength(count = this.options.quantity){
            const n = Math.max(0, Math.floor(Number(count) || 0));
            const capitalizeSentences = this.options.textTransform === 'capitalizeFirstWordInSentence';
            if(n === 0) return '';
            if(n === 1) return capitalizeSentences ? 'A' : 'a';

            // body is n-1 chars, the final period makes it n
            const target = n - 1;
            const maxWordLength = Math.max(...this.sourceArray.map(w => w.length));
            const sentences = [[]];
            let length = 0, sentenceSize = random(6, 12), previous = '';

            const separator = () => {
                if(length === 0) return 0;
                const current = sentences[sentences.length - 1];
                return current.length >= sentenceSize ? 2 : 1; // ". " starts a new sentence
            };
            const add = (word, sep) => {
                if(sep === 2){
                    sentences.push([]);
                    sentenceSize = random(6, 12);
                }
                sentences[sentences.length - 1].push(word);
                length += sep + word.length;
                previous = word;
            };
            const pick = filter => {
                const candidates = this.sourceArray.filter(w => w !== previous && filter(w));
                const pool = candidates.length ? candidates : this.sourceArray.filter(filter);
                return pool[random(0, pool.length - 1)];
            };
            // a leftover of 1 can't be filled (a space plus a word is at least 2)
            const fits = (word, sep) => {
                const rest = target - length - sep - word.length;
                return rest === 0 || rest >= 2;
            };

            // prefix: as many prefix words as fit
            if(this.options.hasPrefix){
                for(const word of parseString(this.options.prefixString)){
                    const sep = length === 0 ? 0 : 1;
                    if(!fits(word, sep)) break;
                    add(word, sep);
                    if(length === target) break;
                }
            }

            // greedy: random words until the rest can be filled by one word
            const canFinish = () => {
                const rest = target - length;
                return length === 0 ? rest <= maxWordLength : rest - 1 <= maxWordLength;
            };
            while(length < target && !canFinish()){
                const sep = separator();
                add(pick(w => fits(w, sep) && target - length - sep - w.length >= 2), sep);
            }

            // exact fill
            if(length < target){
                const sep = length === 0 ? 0 : 1;
                const wordLength = target - length - sep; // stays in the current sentence
                add(pick(w => w.length === wordLength), sep);
            }

            const result = sentences
                .filter(words => words.length)
                .map(words => {
                    const sentence = words.join(' ');
                    return capitalizeSentences ? capitalizeFirstLetter(sentence) : sentence;
                })
                .join('. ');

            return result + '.';
        }


        /**
         * Get lipsum string
         * @returns {*|string|string}
         */
        get(){
            let result;

            if(this.options.type === 'character'){
                // prefix is handled inside getByLength() to keep the exact length
                result = this.getByLength(this.options.quantity);
            }else{
                result = this.getString();

                // prefix
                result = this.options.hasPrefix ? this.setPrefix(result) : result;
            }

            // text transform
            switch(this.options.textTransform){
                case 'uppercase':
                    result = result.toUpperCase();
                    break;
                case 'lowercase':
                    result = result.toLowerCase();
                    break;
                case 'capitalize':
                    result = capitalize(result, true);
                    break;
            }

            return result;
        }


        /**
         * Set prefix text to string
         * @param string
         * @returns {string}
         */
        setPrefix(string){
            const replace = string => {
                const stringArray = string.split(' '),
                    prefixArray = parseString(this.options.prefixString),
                    max = Math.min(stringArray.length, prefixArray.length);

                for(let i = 0; i < max; i++){
                    stringArray[i] = prefixArray[i];
                }

                string = stringArray.join(' ');

                return string;
            };


            if(this.options.type === 'list'){
                // Parse HTML string to get first <li> element
                const tempDiv = document.createElement('div');
                tempDiv.innerHTML = string;
                const firstItem = tempDiv.querySelector('li');
                if(firstItem){
                    const originalText = firstItem.textContent;
                    const replacedText = replace(originalText);
                    return string.replace(originalText, replacedText);
                }
                return string;
            }else{
                return replace(string);
            }
        }
    }


    /**
     * Capitalize all words in string
     * @param string
     * @param force
     * @returns {string}
     */
    function capitalize(string, force){
        string = force ? string.toLowerCase() : string;
        return string.replace(/(\b)([a-zA-Z])/g, function(firstLetter){
            return firstLetter.toUpperCase();
        });
    }


    /**
     * Capitalize the first letter in string
     * @param string
     * @returns {string}
     */
    function capitalizeFirstLetter(string){
        return string.charAt(0).toUpperCase() + string.slice(1);
    }


    /**
     * Get array of words from string
     * @param string
     * @returns {string[]}
     */
    function parseString(string){
        return string.replace(/[^a-zA-Z ]/g, '').trim().split(' ');
    }


    /**
     * get a random integer in range [min;max]
     * @param min
     * @param max
     * @returns {number}
     */
    function random(min, max){
        return Math.floor(Math.random() * (max - min + 1) + min);
    }


    /**
     * Get lipsum
     * @param config
     * @returns {string}
     */
    Lipsum.get = (config) => {
        const options = {
            ...{
                type: 'word',
                quantity: 5,
                hasPrefix: false
            }, ...config
        };

        const lipsum = new LipsumCore(options);

        return lipsum.get();
    };

})(window.Lipsum = window.Lipsum || {});