---
icon: i-tabler:shield-star
navigation:
  title: Validator Trustscore
  order: 3
---

# Nimiq Validator Trustscore

The Validator Trustscore (VTS) helps users assess the reliability of validators in the Nimiq Wallet. This score ranges from 0 to 1, where 0 indicates a validator is not trustworthy, and 1 indicates a highly trustworthy validator. The VTS enables stakers to make informed decisions when selecting validators.

The VTS score is calculated using three key factors:
- **Dominance**: Ensures no validator has excessive influence by penalizing validators with a higher share of the total network stake.
- **Reliability**: Measures how often a validator is rewarded rather than penalized, in the epochs where it was elected and online.
- **Availability**: Measures how often a validator is elected and producing blocks when it could be, over the last 14 days and the last nine months.

::callout{icon="i-tabler-info-circle" color="info"}
The VTS evaluates validators' performance and reliability during block production. It does not assess staking pool reliability or reward payment processes. For insights into staking pools, refer to the [Validators API](https://github.com/nimiq/validators-api) or the [Staking Pools Handbook](https://forum.nimiq.community/t/staking-pools-handbook/2169).
::

The algorithm is designed to promote decentralization, fairness, and consistent network participation. Below is an example of how the VTS might appear in the Nimiq Wallet:

<figure>

<img src="/assets/images/learn/validators-trustscore-wallet-preview.png" alt="The Validator Score in the Wallet" max-h-512 object-contain />

</figure>

---

<!--- The VTS algorithm is open source, with its design and implementation available to the public, just like our blockchain. The implementation is currently under development and will be available as an `npm` package. An API may also be made available for public use to access the score. More information about this API will be provided in the future. This document details the calculation methods for each factor.
https://github.com/nimiq/validators-api--->

## The VTS Technical Breakdown

The VTS algorithm uses three factors: **D**ominance, **R**eliability, and **A**vailability. Each factor is calculated independently, with values ranging from 0 to 1, and their calculation determines the final score.

$$
T = D \times R \times A
$$

The **dominance** factor is based on the dominance of the validator's stake relative to the total stake in the network. **Reliability** and **availability** are based on the validator's behavior in completed epochs over the last nine months (270 days), and availability also uses the last 14 days on its own. The current epoch is not included until it ends, and an epoch lasts about 12 hours. The scores are recalculated every hour.

::callout{icon="i-tabler-info-circle" color="info"}
The curves and constants presented in this document are subject to change at any time in the future. Any updates will be communicated to the community to ensure transparency.
::

### Dominance

The dominance factor ensures that no single validator controls an excessive portion of the network's total stake. Validators with a larger stake receive a lower score to encourage a fairer distribution of control across the network. This approach penalizes disproportionately large stakes while promoting diversity in validator participation.

#### Dominance Ratio

The dominance ratio ($s$) of a validator is calculated using one of two methods, depending on the epoch's state. However, due to technical limitations, only the **Active Epoch Method** is currently implemented and used.

**Active Epoch Method**:
During an active epoch, the dominance ratio is determined by dividing the validator's share by the total network share:

$$
s = \frac{v}{Z}
$$

Where:
- $v$: The validator's share.
- $Z$: The total network share.

This method relies on the `getActiveValidators` function from the [RPC](/rpc/methods/get-active-validators), which provides real-time balances of each active validator.

**Finished Epoch Method**:
For a closed epoch, a less precise fallback method exists, but is not currently implemented. This approach calculates the dominance ratio based on slot distribution across voting blocks. The ratio is derived by dividing the number of slots allocated to a validator by the total slots in the epoch:

$$
s = \frac{sl}{Sl}
$$

Where:

- $sl$: The number of slots allocated to the validator.
- $Sl$: The total number of slots in the epoch.

While this method is defined in the code as `dominanceRatioViaSlots`, it is not actively used in practice.

#### Curve adjustment

After determining the dominance ratio, a curve is applied to calculate the dominance score $S$:

$$
S = \max \left( 0 , 1 - \left( \frac{s}{t} \right)^{k} \right), \quad \text{being } t = 0.15 \text{ and } k=7.5
$$

Where:

- $t = 0.15$ is the threshold.
- $k = 7.5$ is the slope of the curve.

<figure class="mb-16">

<iframe src="https://www.desmos.com/calculator/xynm6uphlq?embed" class="aspect-video w-full" frameborder="0" allowfullscreen></iframe>

<figcaption>

Graph of the dominance factor. The x-axis represents the validator's dominance ratio, and the y-axis represents the dominance score.

</figcaption>

</figure>

The following table illustrates how the dominance score varies with the stake percentage:

| Stake Percentage | Dominance Score  |
| ---------------- | ----------- |
| 0%               | 1           |
| 5%               | 0.999       |
| 7.5%             | 0.994       |
| 10%              | 0.952       |
| 12.5%            | 0.745       |
| >=15%            | 0           |

### Reliability

The reliability factor measures how consistently a validator is rewarded for the batches it takes part in. Validators that are rarely penalized receive a high score, while those that are penalized often receive a lower score. Only the epochs in which the validator was elected and online count. Epochs in which it was offline lower its [availability](#availability) instead. The reliability score is calculated as a weighted moving average over these epochs, emphasizing recent performance.

#### Calculating Reliability for an Epoch

The reliability score for a single epoch $r_i$ is calculated as:

$$
r_i = \frac{C_i}{C_i + P_i}
$$

Where:
- $C_i$: The number of reward inherents the validator received in epoch $i$. Each batch pays a validator at most one reward inherent. Its value depends on the validator's slots that were not penalized, so it is not a count of produced blocks.
- $P_i$: The number of penalize and jail inherents for the validator in epoch $i$.

#### Combining Reliability Scores Across Epochs

To calculate a validator's overall reliability score, we use a weighted moving average of the scores across the $n$ epochs in which the validator was elected and online, numbered from the most recent ($i = 0$) to the oldest ($i = n-1$). More recent epochs are given higher weight:

$$
\bar{R} = \frac{\sum_{i=0}^{n-1} \left( 1-a\frac{i}{n} \right) r_i}{\sum_{i=0}^{n-1} \left( 1-a\frac{i}{n} \right)}, \quad a = 0.5
$$

Where:
- $n$: The number of epochs in the last nine months in which the validator was elected and online.
- $a$ = 0.5: Parameter determining how much weight the oldest epoch receives compared to the newest epoch, helping to balance the influence of recent versus older performance in the weighted moving average.

#### Adjusting for High-Reliability Expectations

The formula for the weighted moving average $\bar{R}$ provides a baseline reliability score. However, to better reflect the high standards expected of validators, an additional adjustment is applied. This adjustment penalizes validators with lower reliability more severely, emphasizing the importance of consistent performance.

The adjusted reliability score $R$ is calculated using the following formula:

$$
R=-c+1-\sqrt{-\bar{R}^{2}+2c\bar{R}+\left(c-1\right)^{2}}
$$

Where:
- $c=-0.16$: Defines the slope of the arc and determines the position of the curve. The adjustment formula is based on a circular arc, with the center of the circle at $(c,−c+1)$.

This adjustment maps the reliability score to a curve, making penalties for lower scores sharper while preserving high scores for reliable validators.

<figure>

<iframe src="https://www.desmos.com/calculator/zqemsh7yay?embed" class="aspect-video w-full" frameborder="0" allowfullscreen></iframe>

<figcaption>

Graph of the reliability score adjustment. The x-axis represents the reliability score, and the y-axis represents the adjusted reliability score. The adjustment curve is derived from a circular arc with a defined center.

</figcaption>

</figure>

<br/>

For example, a validator that receives 9 reward inherents for every penalize or jail inherent, in every epoch, has a baseline reliability score of $\bar{R}=0.9$. When the ratio varies between epochs, recent epochs weigh more than older ones.

### Availability

The availability factor measures how often a validator is elected and producing blocks when it could be. Without it, a validator could have high dominance and reliability scores but still not contribute to the network, for example because it is offline or deactivated.

#### Which Epochs Count

A validator is elected for an epoch at random, weighted by its stake, so a small validator can miss an election without doing anything wrong. Each completed epoch is classified as follows:

| The validator in that epoch | Counts as |
| --- | --- |
| Was elected and rewarded more often than penalized | Available |
| Was elected but never rewarded, or penalized at least as often as rewarded | Unavailable |
| Was not elected, and chance explains it | Not counted |
| Was not elected even though it holds at least 1% of the stake, and the chance of that is below 0.1% | Unavailable |
| Was not elected and had neither stake nor stakers | Unavailable |

The availability score $A$ combines a recent score and a long-term score with equal weight:

$$
A = 0.5 \times A_{recent} + 0.5 \times L
$$

#### Recent Availability

$A_{recent}$ is the share of counted epochs in the last 14 days in which the validator was available:

$$
A_{recent} = \frac{\text{available epochs}}{\text{counted epochs}}
$$

#### Long-Term Availability

The availability for a single epoch $l_i$ is:

$$
l_i =
\begin{cases}
1 & \text{if the validator was available in epoch } i \\
0 & \text{if it was unavailable}
\end{cases}
$$

The counted epochs of the last nine months are combined into a weighted moving average, numbered from the most recent ($i = 0$) to the oldest ($i = n-1$). More recent epochs have higher weights:

$$
\bar{L} = \frac{\sum_{i=0}^{n-1} \left( 1-a\frac{i}{n} \right) l_i}{\sum_{i=0}^{n-1} \left( 1-a\frac{i}{n} \right)}, \quad a = 0.5
$$

Where:
- $n$: The number of counted epochs in the last nine months.
- $a=0.5$: Determines the relative weight of the oldest epoch compared to the most recent one.

An adjustment curve is then applied to the moving average. It reduces the penalty for occasional unavailable epochs, while still rewarding consistent participation:

$$
L=-\bar{L}^{2}+2\bar{L}
$$

<figure>

<iframe src="https://www.desmos.com/calculator/oipaneynho?embed" class="aspect-video w-full" frameborder="0" allowfullscreen></iframe>

<figcaption>

Graph of the availability score adjustment. The x-axis represents the availability score, and the y-axis represents the adjusted availability score.

</figcaption>

</figure>

## Suggestions & Feedback

Like everything in Nimiq, this algorithm is designed with the people in mind. We always welcome feedback and suggestions to make it even better.  If you’d like to share your thoughts, feel free to [open an issue](https://github.com/nimiq/developer-center/issues?q=is:issue+is:open+sort:updated-desc) or join our [Telegram group](https://t.me/joinchat/AAAAAEJW-ozFwo7Er9jpHw).
