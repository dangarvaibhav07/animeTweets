from django import forms
from .models import Tweet
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User


class TweetForm(forms.ModelForm):
    class Meta:
        model = Tweet
        fields = ['text', 'photo']
        widgets = {
            'text': forms.Textarea(attrs={
                'rows': 4,
                'maxlength': 240,
                'placeholder': 'Share a favorite scene, hot take, or anime moment...',
                'class': 'field-textarea',
            }),
            'photo': forms.ClearableFileInput(attrs={
                'accept': 'image/*',
                'class': 'field-file-input',
            }),
        }

class UserRegistrationForm(UserCreationForm):
    email = forms.EmailField()
    class Meta:
        model = User    
        fields = ('username','email','password1','password2')    