import pandas as pd
import numpy as np
from datetime import datetime, timedelta

class PortfolioAnalyzer:
    """Portfolio analysis and optimization utilities"""
    
    def __init__(self):
        pass
    
    def calculate_portfolio_metrics(self, holdings):
        """Calculate portfolio-level metrics"""
        metrics = {
            'total_value': 0,
            'total_invested': 0,
            'total_pnl': 0,
            'total_pnl_percentage': 0,
            'volatility': 0,
            'sharpe_ratio': 0,
            'beta': 0
        }
        
        if not holdings:
            return metrics
        
        for holding in holdings:
            metrics['total_invested'] += holding.get('invested_amount', 0)
            metrics['total_value'] += holding.get('current_value', 0)
        
        metrics['total_pnl'] = metrics['total_value'] - metrics['total_invested']
        
        if metrics['total_invested'] > 0:
            metrics['total_pnl_percentage'] = (metrics['total_pnl'] / metrics['total_invested']) * 100
        
        return metrics
    
    def calculate_risk_metrics(self, returns_data):
        """Calculate risk metrics for the portfolio"""
        if not returns_data or len(returns_data) < 2:
            return {
                'volatility': 0,
                'sharpe_ratio': 0,
                'max_drawdown': 0,
                'var_95': 0
            }
        
        returns = pd.Series(returns_data)
        
        # Volatility (annualized)
        volatility = returns.std() * np.sqrt(252)
        
        # Sharpe Ratio (assuming risk-free rate of 6%)
        risk_free_rate = 0.06
        excess_returns = returns.mean() * 252 - risk_free_rate
        sharpe_ratio = excess_returns / volatility if volatility > 0 else 0
        
        # Maximum Drawdown
        cumulative_returns = (1 + returns).cumprod()
        running_max = cumulative_returns.cummax()
        drawdown = (cumulative_returns - running_max) / running_max
        max_drawdown = drawdown.min()
        
        # Value at Risk (95% confidence)
        var_95 = returns.quantile(0.05)
        
        return {
            'volatility': round(volatility * 100, 2),
            'sharpe_ratio': round(sharpe_ratio, 2),
            'max_drawdown': round(max_drawdown * 100, 2),
            'var_95': round(var_95 * 100, 2)
        }
    
    def optimize_portfolio(self, holdings, target_return=None, max_risk=None):
        """Suggest portfolio optimization based on modern portfolio theory"""
        recommendations = []
        
        if not holdings:
            return recommendations
        
        # Calculate current allocation
        total_value = sum([h.get('current_value', 0) for h in holdings])
        
        if total_value == 0:
            return recommendations
        
        allocations = {}
        for holding in holdings:
            asset_type = holding.get('asset_type', 'UNKNOWN')
            value = holding.get('current_value', 0)
            
            if asset_type not in allocations:
                allocations[asset_type] = 0
            
            allocations[asset_type] += value
        
        # Calculate percentages
        for asset_type in allocations:
            allocations[asset_type] = (allocations[asset_type] / total_value) * 100
        
        # Generate recommendations based on allocation
        if allocations.get('STOCK', 0) > 70:
            recommendations.append({
                'action': 'REDUCE_EQUITY',
                'message': 'Consider reducing equity allocation to manage risk',
                'target_allocation': 60
            })
        
        if allocations.get('FD', 0) + allocations.get('BOND', 0) < 20:
            recommendations.append({
                'action': 'ADD_DEBT',
                'message': 'Add debt instruments for portfolio stability',
                'target_allocation': 25
            })
        
        if allocations.get('MF', 0) < 15:
            recommendations.append({
                'action': 'ADD_MUTUAL_FUNDS',
                'message': 'Consider adding mutual funds for diversification',
                'target_allocation': 20
            })
        
        return recommendations
    
    def calculate_correlation_matrix(self, holdings_returns):
        """Calculate correlation matrix for portfolio holdings"""
        if not holdings_returns or len(holdings_returns) < 2:
            return None
        
        df = pd.DataFrame(holdings_returns)
        correlation_matrix = df.corr()
        
        return correlation_matrix.to_dict()
    
    def suggest_rebalancing(self, current_allocation, target_allocation):
        """Suggest rebalancing actions"""
        actions = []
        
        for asset_type, target_pct in target_allocation.items():
            current_pct = current_allocation.get(asset_type, 0)
            diff = target_pct - current_pct
            
            if abs(diff) > 5:  # Only suggest if difference is more than 5%
                if diff > 0:
                    actions.append({
                        'asset_type': asset_type,
                        'action': 'BUY',
                        'percentage': round(diff, 2),
                        'message': f'Increase {asset_type} allocation by {round(diff, 2)}%'
                    })
                else:
                    actions.append({
                        'asset_type': asset_type,
                        'action': 'SELL',
                        'percentage': round(abs(diff), 2),
                        'message': f'Reduce {asset_type} allocation by {round(abs(diff), 2)}%'
                    })
        
        return actions
