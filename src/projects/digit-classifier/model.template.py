import affineflow as af

class UserDigitCNN(af.nn.Module):
    def __init__(self):
        super().__init__()
        self.conv1 = af.nn.Conv2dLayer(1, 8, 32, 32, kernel_size=3, stride=1, pad=1)
        self.act1 = af.nn.LeakyReLULayer(0.01)
        self.pool1 = af.nn.MaxPool2dLayer(8, 32, 32, kernel_size=2, stride=2, pad=0)
        self.flatten = af.nn.FlattenLayer()
        self.fc = af.nn.DenseLayer(8 * 16 * 16, 10)

    def forward(self, x):
        x = self.pool1(self.act1(self.conv1(x)))
        x = self.flatten(x)
        return self.fc(x)

model = UserDigitCNN()