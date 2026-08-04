import affineflow as af

class UserDigitCNN(af.nn.Module):
    def __init__(self):
        super().__init__()
        self.conv1 = af.nn.Conv2dLayer(1, 16, 32, 32, kernel_size=3, stride=1, pad=1)
        self.act1 = af.nn.LeakyReLULayer(0.01)
        self.pool1 = af.nn.MaxPool2dLayer(16, 32, 32, kernel_size=2, stride=2, pad=0)
        
        self.conv2 = af.nn.Conv2dLayer(16, 32, 16, 16, kernel_size=3, stride=1, pad=1)
        self.act2 = af.nn.LeakyReLULayer(0.01)
        self.pool2 = af.nn.MaxPool2dLayer(32, 16, 16, kernel_size=2, stride=2, pad=0)
        
        self.flatten = af.nn.FlattenLayer()
        self.fc1 = af.nn.DenseLayer(8 * 8 * 32, 128)
        self.act3 = af.nn.LeakyReLULayer(0.01)
        self.fc2 = af.nn.DenseLayer(128, 10)

    def forward(self, x):
        x = self.pool1(self.act1(self.conv1(x)))
        x = self.pool2(self.act2(self.conv2(x)))
        x = self.flatten(x)
        x = self.act3(self.fc1(x))
        x = self.fc2(x)
        return x

model = UserDigitCNN()