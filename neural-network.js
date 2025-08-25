export class NeuralNetwork {
    constructor(inputNodes, hiddenNodes, outputNodes) {
        if (inputNodes instanceof NeuralNetwork) {
             // Copy constructor
            this.inputNodes = inputNodes.inputNodes;
            this.hiddenNodes = inputNodes.hiddenNodes;
            this.outputNodes = inputNodes.outputNodes;
            this.weights_ih = inputNodes.weights_ih.map(row => [...row]);
            this.weights_ho = inputNodes.weights_ho.map(row => [...row]);
            this.generation = inputNodes.generation + 1;
            this.fitness = 0;
        } else {
            this.inputNodes = inputNodes;
            this.hiddenNodes = hiddenNodes;
            this.outputNodes = outputNodes;
            this.weights_ih = this.randomMatrix(this.hiddenNodes, this.inputNodes);
            this.weights_ho = this.randomMatrix(this.outputNodes, this.hiddenNodes);
            this.generation = 1;
            this.fitness = 0;
        }
    }

    randomMatrix(rows, cols) {
        return Array.from({ length: rows }, () =>
            Array.from({ length: cols }, () => Math.random() * 2 - 1)
        );
    }
    
    static from(other) {
        return new NeuralNetwork(other);
    }

    predict(inputs) {
        const hidden = this.multiply(this.weights_ih, inputs).map(x => Math.tanh(x));
        const output = this.multiply(this.weights_ho, hidden).map(x => Math.tanh(x)); // Output between -1 and 1 for movement, 0 and 1 for attack
        output[2] = (output[2] + 1) / 2; // Normalize attack decision to 0-1
        return output;
    }

    multiply(matrix, vector) {
        return matrix.map(row =>
            row.reduce((sum, val, i) => sum + val * vector[i], 0)
        );
    }

    mutate(rate) {
        const mutateMatrix = (matrix) => {
            for (let i = 0; i < matrix.length; i++) {
                for (let j = 0; j < matrix[i].length; j++) {
                    if (Math.random() < rate) {
                        matrix[i][j] += (Math.random() * 2 - 1) * 0.1;
                    }
                }
            }
        };
        mutateMatrix(this.weights_ih);
        mutateMatrix(this.weights_ho);
    }
}