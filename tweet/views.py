from django.shortcuts import render, get_object_or_404, redirect
from django.contrib.auth.decorators import login_required
from django.contrib.auth import login
from django.contrib import messages
from django.db.models import Q
from .models import Tweet
from .forms import TweetForm, UserCreationForm


def index(request):
    return render(request, 'index.html')


def tweet_list(request):
    query = request.GET.get('q', '').strip()
    all_tweets = Tweet.objects.select_related('user').order_by('-created_at')
    total_count = all_tweets.count()
    media_count = all_tweets.exclude(photo='').exclude(photo__isnull=True).count()
    creator_count = all_tweets.values('user_id').distinct().count()

    if query:
        tweets = all_tweets.filter(
            Q(text__icontains=query) | Q(user__username__icontains=query)
        )
    else:
        tweets = all_tweets

    context = {
        'tweets': tweets,
        'query': query,
        'total_count': total_count,
        'media_count': media_count,
        'creator_count': creator_count,
        'result_count': tweets.count(),
    }
    return render(request, 'tweet_list.html', context)


@login_required
def tweet_create(request):
    if request.method == "POST":
        form = TweetForm(request.POST, request.FILES)
        if form.is_valid():
            tweet = form.save(commit=False)
            tweet.user = request.user
            tweet.save()
            messages.success(request, 'Your anime post is live!')
            return redirect('tweet_list')
    else:
        form = TweetForm()
    return render(request, 'tweet_form.html', {'form': form})


@login_required
def tweet_edit(request, tweet_id):
    tweet = get_object_or_404(Tweet, pk=tweet_id, user=request.user)
    if request.method == "POST":
        form = TweetForm(request.POST, request.FILES, instance=tweet)
        if form.is_valid():
            tweet = form.save(commit=False)
            tweet.user = request.user
            tweet.save()
            messages.success(request, 'Post updated successfully.')
            return redirect('tweet_list')
    else:
        form = TweetForm(instance=tweet)

    return render(request, 'tweet_form.html', {'form': form, 'tweet': tweet})


@login_required
def tweet_delete(request, tweet_id):
    tweet = get_object_or_404(Tweet, pk=tweet_id, user=request.user)
    if request.method == "POST":
        tweet.delete()
        messages.success(request, 'Post deleted.')
        return redirect('tweet_list')
    return render(request, 'tweet_cofirm_delete.html', {'tweet': tweet})


def register(request):
    if request.method == 'POST':
        form = UserCreationForm(request.POST)
        if form.is_valid():
            user = form.save(commit=False)
            user.set_password(form.cleaned_data['password1'])
            user.save()
            login(request, user)
            messages.success(request, f'Welcome to AnimeTweet, {user.username}!')
            return redirect('tweet_list')
    else:
        form = UserCreationForm()

    return render(request, 'Registration/register.html', {'form': form})        

